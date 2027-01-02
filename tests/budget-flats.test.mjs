import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {flatFor,flatsOf,OTHERS} from '../web/src/core/compare.js';
import {PROMOTED} from '../web/src/core/hub.js';
import {canStand,footprint,furniture,floorPlan,homeView,HOME_YAW,movedTo,pieceAt,quarterTurn,settle} from '../web/src/core/home3d.js';

const {projects}=JSON.parse(readFileSync(new URL('../web/public/hub.json',import.meta.url),'utf8'));
const houses=[PROMOTED,...OTHERS].flatMap(name=>flatsOf(projects,name));
test('a sum buys only a flat that exists, never for more than the sum',()=>{
 for(const {flats} of houses){
  let before=0;
  for(let money=10e6;money<=120e6;money+=1e6){
   const {best,short,cheapest}=flatFor(flats,money);
   if(!best){assert.ok(short>0&&cheapest.price-money===short);continue}
   assert.ok(best.area>=best.least-1e-9&&best.area<=best.most+1e-9,'outside the sizes on sale');
   assert.ok(best.area*best.perMetre<=money+1);
   assert.ok(Math.abs(best.area*best.perMetre+best.left-money)<1);
   assert.ok(best.area>=before-1e-9,'more money, a smaller flat');before=best.area;
  }
 }
 assert.equal(flatFor([],1e7),null);
});
test('a real flat is drawn with its own number of rooms, furnished and free of overlaps',()=>{
 for(const {flats} of houses)for(const {rooms,least,most} of flats)for(const area of [least,(least+most)/2,most]){
  assert.equal(floorPlan(area,rooms).rooms.filter(r=>['studio','main','living','bedroom','kids'].includes(r.type)).length,rooms,`${rooms} rooms at ${area}`);
  const items=furniture(area,rooms);assert.ok(items.length>5);
  items.forEach((item,i)=>assert.ok(canStand(item,items.filter((_,j)=>j!==i),area,rooms),`${rooms} rooms, ${area} m², piece ${i}`));
 }
});
test('furniture is found under the pointer, moves inside the flat and keeps its size when turned',()=>{
 const area=60,rooms=2,items=furniture(area,rooms),view=homeView(700,500,{area,fit:area,yaw:HOME_YAW});
 for(const [x,y] of [[0,0],[3.2,1.1],[8,6]]){const [sx,sy]=view.P(x,y,0),[a,b]=view.floor(sx,sy);assert.ok(Math.abs(a-x)+Math.abs(b-y)<1e-6)}
 const spot=footprint(items[0]),[sx,sy]=view.P(spot.x+spot.w/2,spot.y+spot.d/2,.02);
 assert.ok(pieceAt(view,items,sx,sy)>=0);assert.equal(pieceAt(view,items,2,2),-1);
 const far=footprint(movedTo(items[0],99,-99,area));assert.ok(far.x+far.w<=view.W+1e-9&&far.y>=0);
 // Dropped on a wall or on another piece, it stands nearby instead of overlapping.
 const plant=items.length-1,rest=items.slice(0,plant);let placed=0;
 for(let x=.5;x<view.W;x+=.7)for(let y=.5;y<view.D;y+=.7){const next=settle(movedTo(items[plant],x,y,area),rest,area,rooms);if(next){placed++;assert.ok(canStand(next,rest,area,rooms))}}
 assert.ok(placed>60,String(placed));
 let turns=0;
 items.forEach((item,i)=>{const others=items.filter((_,j)=>j!==i),next=quarterTurn(item,others,area,rooms);if(!next)return;turns++;
  const a=footprint(item),b=footprint(next);assert.ok(Math.abs(a.w-b.d)<1e-9&&Math.abs(a.d-b.w)<1e-9);assert.ok(canStand(next,others,area,rooms))});
 assert.ok(turns>items.length/2,`only ${turns} of ${items.length} can be turned`);
});
