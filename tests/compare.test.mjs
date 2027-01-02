import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {canCompare,COMPARE_LIMIT,flatKey,flatsOf,isOwn,OTHERS,sideBySide,toggleChoice} from '../web/src/core/compare.js';
import {PROMOTED} from '../web/src/core/hub.js';
const {projects}=JSON.parse(readFileSync(new URL('../web/public/hub.json',import.meta.url)));
const OZAT=flatKey('gbg-ozat',1);

test('a flat is picked and unpicked, and no more than the limit fit',()=>{
 assert.deepEqual(toggleChoice([],OZAT),[OZAT]);
 assert.deepEqual(toggleChoice([OZAT,'a:1'],OZAT),['a:1']);
 const full=[OZAT,'a:1','a:2','a:3'];assert.equal(full.length,COMPARE_LIMIT);
 assert.equal(toggleChoice(full,'a:4'),full);
 assert.equal(toggleChoice(full,'a:1').length,COMPARE_LIMIT-1);
});
test('any homes are compared with each other, next to the GBG home the visitor chose',()=>{
 assert.ok(isOwn('gbg-ozat')&&isOwn(OZAT)&&isOwn(flatKey('korter-4355',3))&&!isOwn('korter-3554:1'));
 const others=['korter-3554:2','korter-4285:3'];
 // Nothing is chosen for the visitor, and nothing opens before the choice.
 assert.deepEqual(sideBySide(others,null),others);assert.equal(canCompare(sideBySide(others,null)),false);
 assert.deepEqual(sideBySide([],'gbg-ozat'),[]);
 // The chosen development comes first, with as many rooms as the first of the others.
 for(const house of ['gbg-ozat','korter-4355']){
  assert.deepEqual(sideBySide(others,house),[house+':2',...others]);
  assert.ok(canCompare(sideBySide(others,house)));
  assert.deepEqual(sideBySide(['korter-3554'],house),[house,'korter-3554']);
 }
 // A GBG flat picked by hand is kept as it is.
 assert.deepEqual(sideBySide(['korter-3554:2',OZAT],'korter-4355'),[OZAT,'korter-3554:2']);
 assert.ok(canCompare([OZAT,flatKey('korter-4355',1)]));assert.equal(canCompare([OZAT]),false);
 assert.ok(projects.every(project=>!project.id.includes(':')));
 for(const limit of [3,4]){
  let list=[];for(const project of projects.filter(item=>!isOwn(item.id)).slice(0,9))list=toggleChoice(list,project.id,limit);
  assert.equal(list.length,limit-1);assert.equal(sideBySide(list,'gbg-ozat').length,limit);
 }
});
test('every company brings real priced flats from the catalogue, chosen by one rule',()=>{
 const byId=new Map(projects.map(project=>[project.id,project])),seen=new Set();
 for(const name of [PROMOTED,...OTHERS]){
  const houses=flatsOf(projects,name),flats=houses.flatMap(house=>house.flats);
  assert.equal(flats.length,name==='NAK'?3:6,name);
  for(const {key,project,rooms,price,least,most} of flats){
   assert.ok(!seen.has(key));seen.add(key);
   assert.equal(byId.get(project.id).developer,name);
   assert.deepEqual(byId.get(project.id).units.find(([count])=>count===rooms),[rooms,price,least,most]);
   assert.ok(price>0&&least>0&&most>=least&&(project.source||project.site));
  }
  // The two least expensive developments, for GBG and for the others alike.
  const first=projects.filter(project=>project.developer===name&&[1,2,3].every(rooms=>project.units.some(unit=>unit[0]===rooms&&unit[1]))).map(project=>project.units.find(unit=>unit[0]===1)[1]).sort((a,b)=>a-b);
  assert.deepEqual(houses.map(house=>house.flats[0].price),first.slice(0,2));
 }
 assert.ok(isOwn(flatsOf(projects,PROMOTED)[0].flats[0].key));
});
