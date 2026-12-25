import test from 'node:test';
import assert from 'node:assert/strict';
import {homeSize,furniture} from '../web/src/core/home3d.js';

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
