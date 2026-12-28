import test from 'node:test';
import assert from 'node:assert/strict';
import {homeSize,furniture,floorPlan,roomCount} from '../web/src/core/home3d.js';

test('the drawn floor has exactly the requested area',()=>{
  for(const a of [12,33.5,50,71.5,140,400]){const {w,d}=homeSize(a);assert.ok(Math.abs(w*d-a)<1e-9);assert.ok(w>d)}
});
test('furniture stays inside the flat and never overlaps at any size',()=>{
  for(let a=5;a<=400;a+=.5){
    const {w,d}=homeSize(a);
    const f=furniture(a).map(i=>({x0:Math.min(...i.boxes.map(b=>b.x)),y0:Math.min(...i.boxes.map(b=>b.y)),x1:Math.max(...i.boxes.map(b=>b.x+b.w)),y1:Math.max(...i.boxes.map(b=>b.y+b.d))}));
    f.forEach((p,i)=>{
      assert.ok(p.x0>=0&&p.y0>=0&&p.x1<=w+1e-9&&p.y1<=d+1e-9,`outside at ${a} m², item ${i}`);
      f.slice(i+1).forEach((q,j)=>assert.ok(p.x1<=q.x0+1e-9||q.x1<=p.x0+1e-9||p.y1<=q.y0+1e-9||q.y1<=p.y0+1e-9,`overlap at ${a} m²: ${i} and ${i+1+j}`));
    });
  }
});

const rect=i=>{const x=Math.min(...i.boxes.map(b=>b.x)),y=Math.min(...i.boxes.map(b=>b.y));return {x,y,w:Math.max(...i.boxes.map(b=>b.x+b.w))-x,d:Math.max(...i.boxes.map(b=>b.y+b.d))-y}};
const hit=(p,q)=>p.x<q.x+q.w-1e-9&&q.x<p.x+p.w-1e-9&&p.y<q.y+q.d-1e-9&&q.y<p.y+p.d-1e-9;

test('a bigger flat has more rooms and more furniture',()=>{
  assert.deepEqual([25,40,55,80,110,150,200,300,400].map(roomCount),[1,1,2,3,4,5,6,7,8]);
  const counts=[20,40,55,80,110,150,200,300,400].map(a=>furniture(a).length);
  counts.forEach((n,i)=>i&&assert.ok(n>counts[i-1],`${n} items after ${counts[i-1]}`));
});
test('furniture never stands in a wall or a doorway, and every room gets some',()=>{
  for(let a=12;a<=400;a+=.5){
    const {rooms,walls,doors}=floorPlan(a),items=furniture(a).map(rect);
    for(const p of items){assert.ok(!walls.some(w=>hit(p,w)),`wall at ${a} m²`);assert.ok(!doors.some(d=>hit(p,d)),`doorway at ${a} m²`)}
    for(const r of rooms)assert.ok(items.some(p=>hit(p,r)),`empty ${r.type} at ${a} m²`);
  }
});
