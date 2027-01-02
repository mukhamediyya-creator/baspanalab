// Draws the quiet map of Astana under the dots of the home page: river, lakes, parks and main streets, in the colours of the site.
//   node scripts/astana-map.mjs              asks Overpass
//   node scripts/astana-map.mjs <file.json>  reads an answer saved earlier
// Map data © OpenStreetMap contributors, ODbL. The frame is the same as in web/src/components/home/city-map.tsx.
import {readFileSync,writeFileSync} from 'node:fs';
import {FRAME,place} from '../web/src/core/astana-frame.js';
const css=readFileSync(new URL('../web/src/index.css',import.meta.url),'utf8');
const color=name=>{const found=css.match(new RegExp(`--map-${name}: (#[0-9a-f]{6});`));if(!found)throw Error('no token --map-'+name);return found[1]};
const QUERY=`[out:json][timeout:120][bbox:${FRAME.south-.005},${FRAME.west-.005},${FRAME.north+.005},${FRAME.east+.005}];(
way["highway"~"^(motorway|trunk|primary|secondary|tertiary)$"];way["natural"="water"];relation["natural"="water"];way["waterway"~"^(river|canal)$"];
way["leisure"="park"];relation["leisure"="park"];way["landuse"~"^(forest|residential)$"];relation["landuse"~"^(forest|residential)$"];
way["natural"="wood"];relation["natural"="wood"];way["railway"="rail"]["service"!~"."];);out geom qt;`;
const saved=process.argv[2];
const {elements}=saved?JSON.parse(readFileSync(saved,'utf8')):await (await fetch('https://overpass-api.de/api/interpreter',{method:'POST',headers:{'User-Agent':'map-bake/1.0'},body:new URLSearchParams({data:QUERY})})).json();

const line=geometry=>(geometry??[]).filter(Boolean).map(({lat,lon})=>place(lon,lat));
const same=(a,b)=>Math.abs(a[0]-b[0])<1e-6&&Math.abs(a[1]-b[1])<1e-6;
/** Pieces that share an end become one line: fewer points, and no gaps where two pieces of a street meet. */
function join(lines){
 const open=lines.filter(l=>l.length>1).map(l=>[...l]),key=p=>p[0].toFixed(4)+','+p[1].toFixed(4),out=[];
 const ends=new Map();
 const add=l=>{for(const p of [l[0],l.at(-1)]){const k=key(p);ends.set(k,(ends.get(k)??new Set()).add(l))}};
 const drop=l=>{for(const p of [l[0],l.at(-1)])ends.get(key(p))?.delete(l)};
 open.forEach(add);const left=new Set(open);
 for(const first of open){
  if(!left.has(first))continue;left.delete(first);drop(first);let now=first;
  for(let grown=true;grown&&!same(now[0],now.at(-1));){
   grown=false;
   for(const atEnd of [true,false]){
    const at=atEnd?now.at(-1):now[0],next=[...(ends.get(key(at))??[])][0];if(!next)continue;
    left.delete(next);drop(next);
    const piece=same(next[0],at)?next:[...next].reverse();
    now=atEnd?[...now,...piece.slice(1)]:[...[...piece].reverse().slice(0,-1),...now];grown=true;break;
   }
  }
  out.push(now);
 }
 return out;
}
/** Douglas-Peucker: leaves only the bends that can be seen. */
function simplify(l,far){
 if(l.length<3)return l;
 const [a,b]=[l[0],l.at(-1)],dx=b[0]-a[0],dy=b[1]-a[1],len=Math.hypot(dx,dy);let most=0,at=0;
 for(let i=1;i<l.length-1;i++){const d=len?Math.abs(dy*l[i][0]-dx*l[i][1]+b[0]*a[1]-b[1]*a[0])/len:Math.hypot(l[i][0]-a[0],l[i][1]-a[1]);if(d>most){most=d;at=i}}
 return most>far?[...simplify(l.slice(0,at+1),far).slice(0,-1),...simplify(l.slice(at),far)]:[a,b];
}
const area=l=>Math.abs(l.reduce((sum,[x,y],i)=>{const [u,v]=l[(i+1)%l.length];return sum+x*v-u*y},0))/2;
const num=v=>String(Math.round(v*10)/10);
const path=(l,closed)=>'M'+l.map(p=>p.map(num).join(' ')).join('L')+(closed?'Z':'');
const is=(key,...values)=>e=>values.includes(e.tags?.[key]);
function shapes(test,least,far=.7){
 return elements.filter(test).flatMap(e=>{
  const rings=e.type==='relation'?join(e.members.filter(m=>m.geometry).map(m=>line(m.geometry))):[line(e.geometry)];
  return rings.filter(r=>r.length>3&&area(r)>least).map(r=>path(simplify(r,far),true)).join('')||[];
 }).join('');
}
const lines=(test,least=0,far=.6)=>join(elements.filter(e=>e.type==='way'&&test(e)).map(e=>line(e.geometry))).map(l=>simplify(l,far))
 .filter(l=>l.reduce((sum,p,i)=>i?sum+Math.hypot(p[0]-l[i-1][0],p[1]-l[i-1][1]):0,0)>=least).map(l=>path(l)).join('');
const fill=(d,color)=>`<path fill="${color}" fill-rule="evenodd" d="${d}"/>`;
const stroke=(d,color,width,extra='')=>`<path fill="none" stroke="${color}" stroke-width="${width}" stroke-linejoin="round" stroke-linecap="round"${extra} d="${d}"/>`;
const big=lines(is('highway','motorway','trunk','primary'),12),middle=lines(is('highway','secondary'),14),small=lines(is('highway','tertiary'),22,.9);
const svg=`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${FRAME.width} ${FRAME.height}"><!-- Map data © OpenStreetMap contributors, ODbL --><rect width="100%" height="100%" fill="${color('land')}"/>`
 +fill(shapes(is('landuse','residential'),60,1),color('built'))
 +fill(shapes(e=>is('landuse','forest')(e)||is('natural','wood')(e),60,1),color('wood'))
 +fill(shapes(is('leisure','park'),25),color('park'))
 +stroke(lines(is('waterway','canal')),color('water'),2.5)+stroke(lines(is('waterway','river')),color('water'),4)
 +fill(shapes(is('natural','water'),8,.5),color('water'))
 +stroke(lines(is('railway','rail'),60),color('rail'),1.6,' stroke-dasharray="7 5"')
 +stroke(small,color('street'),2.2)+stroke(middle,color('street'),3.8)
 +stroke(big,color('road-edge'),7.4)+stroke(big,color('road'),5)
 +'</svg>\n';
writeFileSync(new URL('../web/public/astana-map.svg',import.meta.url),svg);
console.log('astana-map.svg, '+Math.round(svg.length/1024)+' KB');
