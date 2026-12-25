// 3D view of "how big is N square metres": one open flat drawn to scale, no room partitions.
// Plain canvas with a small perspective projection, so no 3D library has to be downloaded.
// Units are metres: x along the long side, y along the short side, z up.
const RATIO=1.35,WALL=2.7,THICK=.2;
export function homeSize(area){const a=Math.max(4,area),w=Math.sqrt(a*RATIO);return {w,d:a/w}}

// Real furniture sizes. An item appears once the flat is large enough for it.
export function furniture(area){
  const {w:W,d:D}=homeSize(area),items=[];
  const add=(from,boxes)=>{if(area>=from)items.push({grow:Math.min(1,(area-from)/2+.05),boxes})};
  const b=(x,y,w,d,h,color,z=0)=>({x,y,z,w,d,h,color});
  add(14,[b(.1,.1,.65,.65,1.9,'#dfe6e2')]);
  add(14,[b(.8,.1,Math.min(2.4,W*.3),.62,.86,'#7fb39c'),b(.8,.1,Math.min(2.4,W*.3),.64,.05,'#4b6b5f',.86)]);
  add(14,[b(W-2.1,.5,1.9,1.6,.3,'#b98d5a'),b(W-2.08,.53,1.86,1.54,.2,'#ffffff',.3),b(W-2.08,.53,1.2,1.54,.05,'#8cc9ad',.5),b(W-.62,.68,.36,.55,.1,'#eef4f0',.5),b(W-.62,1.37,.36,.55,.1,'#eef4f0',.5),b(W-.2,.5,.1,1.6,1,'#a57a4a')]);
  add(20,[b(.1,D-2.6,.25,2.1,.8,'#2f8f6d'),b(.35,D-2.6,.65,2.1,.42,'#3fa982')]);
  add(20,[b(1.45,D-2.05,.6,1,.38,'#c79a63')]);
  add(26,[b(W-.7,2.3,.6,1.6,2.2,'#d9c3a0')]);
  const tx=W*.5-.2,ty=D*.45;
  add(38,[b(tx,ty,1.4,.85,.74,'#c79a63')]);
  for(const [x,y] of [[tx+.12,ty-.45],[tx+.85,ty-.45],[tx+.12,ty+.9],[tx+.85,ty+.9]])add(38,[b(x,y,.4,.4,.45,'#5f8f7d')]);
  add(38,[b(.25,1.45,.32,.32,.35,'#b5673f'),b(.17,1.37,.48,.48,.75,'#4f9a63',.35)]);
  add(62,[b(W-2.1,D-1.6,1.9,1.4,.3,'#b98d5a'),b(W-2.08,D-1.57,1.86,1.34,.2,'#ffffff',.3),b(W-2.08,D-1.57,1.2,1.34,.05,'#e8cf8a',.5),b(W-.2,D-1.6,.1,1.4,.9,'#a57a4a')]);
  add(75,[b(W*.5-.6,.1,1.3,.6,.74,'#c79a63'),b(W*.5-.25,.18,.6,.06,.4,'#22423a',.74)]);
  add(110,[b(W*.5,D-.45,2.1,.25,.8,'#2f8f6d'),b(W*.5,D-1.1,2.1,.65,.42,'#3fa982')]);
  return items;
}

const shade=(hex,k)=>{const n=parseInt(hex.slice(1),16),f=v=>Math.max(0,Math.min(255,Math.round(v*k)));return `rgb(${f(n>>16)},${f(n>>8&255)},${f(n&255)})`};
const smooth=(a,b,v)=>{const t=Math.max(0,Math.min(1,(v-a)/(b-a)));return t*t*(3-2*t)};
const HOME_YAW=2.48;

export function drawHome(ctx,width,height,{area,fit,yaw,pitch=.66,meter=v=>v.toFixed(1)+' m'}){
  const {w:W,d:D}=homeSize(area),big=homeSize(fit),radius=Math.hypot(big.w,big.d)/2+.6;
  const cos=Math.cos(yaw),sin=Math.sin(yaw),cp=Math.cos(pitch),sp=Math.sin(pitch),dist=radius*5;
  const scale=Math.min(width/(radius*2.3),height/(radius*2*sp+WALL*1.75));
  const cy=height*.55+WALL*cp*scale*.42;
  const depthOf=(x,y)=>(x-W/2)*sin+(y-D/2)*cos;
  const P=(x,y,z)=>{const px=(x-W/2)*cos-(y-D/2)*sin,py=depthOf(x,y),k=scale*dist/(dist+py*cp-z*sp);return [width/2+px*k,cy-(z*cp+py*sp)*k,k]};
  const poly=(pts,fill,stroke)=>{ctx.beginPath();pts.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]));ctx.closePath();if(fill){ctx.fillStyle=fill;ctx.fill()}if(stroke){ctx.strokeStyle=stroke;ctx.stroke()}};
  const facing=q=>{let s=0;for(let i=0;i<q.length;i++){const a=q[i],b=q[(i+1)%q.length];s+=a[0]*b[1]-b[0]*a[1]}return s<0};
  const box=({x,y,z=0,w,d,h,color},top,light=[.84,.74,.8,.9])=>{
    const c=[[x,y],[x+w,y],[x+w,y+d],[x,y+d]],lo=c.map(p=>P(p[0],p[1],z)),hi=c.map(p=>P(p[0],p[1],z+h));
    for(let i=0;i<4;i++){const j=(i+1)%4,q=[lo[i],lo[j],hi[j],hi[i]];if(facing(q)){const f=shade(color,light[i]);poly(q,f,f)}}
    const t=top||color;poly(hi,t,shade(t,.94));
  };
  ctx.clearRect(0,0,width,height);ctx.lineWidth=1;ctx.lineJoin='round';
  // Ground shadow, slab and floor
  ctx.save();ctx.shadowColor='rgba(15,55,49,.35)';ctx.shadowBlur=36;ctx.shadowOffsetY=18;poly([P(-THICK,-THICK,-.3),P(W+THICK,-THICK,-.3),P(W+THICK,D+THICK,-.3),P(-THICK,D+THICK,-.3)],'#7c9a8c');ctx.restore();
  box({x:-THICK,y:-THICK,z:-.3,w:W+2*THICK,d:D+2*THICK,h:.3,color:'#8fae9f'});
  poly([P(0,0,0),P(W,0,0),P(W,D,0),P(0,D,0)],'#ecdfc6');
  // One floor tile is exactly one square metre.
  ctx.strokeStyle='rgba(120,92,48,.34)';
  const line=(a,b)=>{ctx.beginPath();ctx.moveTo(a[0],a[1]);ctx.lineTo(b[0],b[1]);ctx.stroke()};
  if(W<80){for(let x=1;x<W;x++)line(P(x,0,0),P(x,D,0));for(let y=1;y<D;y++)line(P(0,y,0),P(W,y,0))}
  // Walls: the far ones stand full height, the ones between us and the flat sink to a kerb.
  const sides=[
    {n:-cos,box:{x:-THICK,y:-THICK,w:W+2*THICK,d:THICK},len:W,at:(s,o,z)=>P(s,o,z),step:2.6},
    {n:sin,box:{x:W,y:0,w:THICK,d:D},len:D,at:(s,o,z)=>P(W-o,s,z),step:3},
    {n:cos,box:{x:-THICK,y:D,w:W+2*THICK,d:THICK},len:W,at:(s,o,z)=>P(s,D-o,z),door:true},
    {n:-sin,box:{x:-THICK,y:0,w:THICK,d:D},len:D,at:(s,o,z)=>P(o,s,z),step:3}
  ].map(s=>({...s,up:smooth(-.12,.2,s.n)}));
  const wall=s=>{
    const h=.12+(WALL-.12)*s.up;box({...s.box,h,color:'#f8f6ef'},'#0f3731',[.97,.9,.93,.98]);
    if(s.up<.35)return;
    ctx.save();ctx.globalAlpha=smooth(.35,1,s.up);const top=v=>Math.min(v,h);
    if(s.door){const x=s.len*.5-.45;poly([s.at(x,0,0),s.at(x+.9,0,0),s.at(x+.9,0,top(2.1)),s.at(x,0,top(2.1))],'#a57a4a','#7d5a34')}
    else{const count=Math.max(1,Math.floor(s.len/s.step)),gap=s.len/count,ww=Math.min(1.5,gap*.62);
      for(let i=0;i<count;i++){const a=gap*(i+.5)-ww/2,b=a+ww,m=(a+b)/2;
        poly([s.at(a,.35,0),s.at(b,.35,0),s.at(b+.5,2.1,0),s.at(a+.5,2.1,0)],'rgba(255,250,214,.55)');
        poly([s.at(a,0,.95),s.at(b,0,.95),s.at(b,0,top(2.25)),s.at(a,0,top(2.25))],'#bfe3ee','#ffffff');
        ctx.strokeStyle='#ffffff';ctx.lineWidth=2;line(s.at(m,0,.95),s.at(m,0,top(2.25)));ctx.lineWidth=1}}
    ctx.restore();
  };
  sides.filter(s=>s.up>.02).sort((a,b)=>b.n-a.n).forEach(wall);
  // Furniture and a person for scale, far to near
  const person={x:W*.42+.2,y:Math.max(.5,D-.85)};
  const things=furniture(area).map(item=>{const f=item.boxes.reduce((r,b)=>({x0:Math.min(r.x0,b.x),y0:Math.min(r.y0,b.y),x1:Math.max(r.x1,b.x+b.w),y1:Math.max(r.y1,b.y+b.d)}),{x0:1e9,y0:1e9,x1:-1e9,y1:-1e9});return {...item,f,depth:depthOf((f.x0+f.x1)/2,(f.y0+f.y1)/2)}});
  for(const {f} of things)poly([P(f.x0-.04,f.y0-.04,0),P(f.x1+.14,f.y0-.04,0),P(f.x1+.14,f.y1+.14,0),P(f.x0-.04,f.y1+.14,0)],'rgba(60,45,20,.13)');
  const figure=()=>{const [fx,fy,k]=P(person.x,person.y,0),up=z=>P(person.x,person.y,z),limb=(z0,z1,wd,color)=>{ctx.strokeStyle=color;ctx.lineCap='round';ctx.lineWidth=wd*k;const a=up(z0),b=up(z1);line(a,b)};
    ctx.fillStyle='rgba(60,45,20,.2)';ctx.beginPath();ctx.ellipse(fx,fy,.3*k,.17*k,0,0,7);ctx.fill();
    limb(.1,.8,.2,'#22423a');limb(.85,1.25,.32,'#e08a2e');const h=up(1.6);ctx.fillStyle='#7a4a2c';ctx.beginPath();ctx.arc(h[0],h[1],.135*k,0,7);ctx.fill();ctx.lineWidth=1;ctx.lineCap='butt'};
  things.push({figure:true,depth:depthOf(person.x,person.y)});
  things.sort((a,b)=>b.depth-a.depth).forEach(t=>{if(t.figure)return figure();
    [...t.boxes].sort((a,b)=>(a.z||0)-(b.z||0)||depthOf(b.x+b.w/2,b.y+b.d/2)-depthOf(a.x+a.w/2,a.y+a.d/2)).forEach(b=>box({...b,z:b.z*t.grow,h:b.h*t.grow}))});
  sides.filter(s=>s.up<=.02).forEach(wall);
  // Side lengths along the two near edges
  ctx.font='700 13px "Golos Text",system-ui,sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';
  const label=(a,b,text)=>{ctx.strokeStyle='#0f3731';ctx.lineWidth=1.5;line(a,b);for(const p of [a,b]){ctx.fillStyle='#0f3731';ctx.beginPath();ctx.arc(p[0],p[1],2.5,0,7);ctx.fill()}
    const x=(a[0]+b[0])/2,y=(a[1]+b[1])/2,tw=ctx.measureText(text).width+16;ctx.fillStyle='#fff';ctx.beginPath();ctx.roundRect?ctx.roundRect(x-tw/2,y-12,tw,24,12):ctx.rect(x-tw/2,y-12,tw,24);ctx.fill();ctx.fillStyle='#0f3731';ctx.fillText(text,x,y+.5)};
  const ny=cos<0?D+.65:-.65,nx=sin>0?-.65:W+.65;
  label(P(0,ny,0),P(W,ny,0),meter(W));label(P(nx,0,0),P(nx,D,0),meter(D));
}

// Rotation and size survive re-rendering of the page around the canvas.
const view={yaw:HOME_YAW,area:null,fit:null};
let stop=null;
export function mountHome3d(stage,{area,fit,meter}){
  stop?.();if(!stage)return;
  const canvas=stage.querySelector('canvas'),ctx=canvas.getContext('2d'),calm=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let frame=0,alive=true,anim=null;
  // Same scale for every city, so a smaller flat really looks smaller.
  const target=o=>({area:Math.max(4,o.area),fit:Math.max(o.area,Math.min(o.fit,o.area*2.4))});
  const paint=()=>{const r=canvas.getBoundingClientRect(),dpr=Math.min(2,devicePixelRatio||1);if(!r.width)return;
    const w=Math.round(r.width*dpr),h=Math.round(r.height*dpr);if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h}
    ctx.setTransform(dpr,0,0,dpr,0,0);drawHome(ctx,r.width,r.height,{...view,meter})};
  const tick=now=>{frame=0;if(!alive)return;
    if(anim){const t=Math.min(1,(now-anim.start)/anim.ms),e=1-(1-t)**4;for(const k of Object.keys(anim.to))view[k]=anim.from[k]+(anim.to[k]-anim.from[k])*e;if(t===1)anim=null}
    paint();if(anim)request()};
  const request=()=>{if(!frame&&alive)frame=requestAnimationFrame(tick)};
  const glide=(to,ms)=>{if(calm){Object.assign(view,to);anim=null}else anim={from:Object.fromEntries(Object.keys(to).map(k=>[k,view[k]])),to,start:performance.now(),ms};request()};
  const first=view.area===null,goal=target({area,fit});
  if(first)Object.assign(view,goal);else if(goal.area!==view.area||goal.fit!==view.fit)glide(goal,700);
  let drag=null;
  canvas.addEventListener('pointerdown',e=>{drag=e.clientX;anim=null;Object.assign(view,goal);canvas.setPointerCapture(e.pointerId);stage.classList.add('is-drag')});
  canvas.addEventListener('pointermove',e=>{if(drag===null)return;view.yaw-=(e.clientX-drag)*.009;drag=e.clientX;request()});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(type,()=>{drag=null;stage.classList.remove('is-drag')});
  stage.querySelectorAll('[data-home-turn]').forEach(b=>b.addEventListener('click',()=>glide({...goal,yaw:view.yaw+Number(b.dataset.homeTurn)*Math.PI/4},500)));
  const watch=new ResizeObserver(request);watch.observe(canvas);document.fonts?.ready.then(request);request();
  stop=()=>{alive=false;cancelAnimationFrame(frame);watch.disconnect();stop=null};
  return {show(o){Object.assign(goal,target(o));glide({...goal},700)}};
}
