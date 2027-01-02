import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {FRAME,place} from '../web/src/core/astana-frame.js';

const read=path=>readFileSync(new URL(path,import.meta.url),'utf8');
test('the drawn map of Astana and the dots on it share one frame, and every development fits in it',()=>{
 const svg=read('../web/public/astana-map.svg');
 assert.ok(svg.includes(`viewBox="0 0 ${FRAME.width} ${FRAME.height}"`));
 assert.match(svg,/OpenStreetMap/);
 for(const [lon,lat] of JSON.parse(read('../web/src/core/astana-points.json')).points){
  const [x,y]=place(lon,lat);
  assert.ok(x>10&&x<FRAME.width-10&&y>10&&y<FRAME.height-10,`${lon}, ${lat}`);
 }
});
