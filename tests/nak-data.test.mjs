import test from 'node:test';
import assert from 'node:assert/strict';
import {nakData} from '../web/src/core/nak-data.js';

test('NAK lists three developments under construction and three ready ones',()=>{
 assert.equal(nakData.projects.filter(p=>!p.built).length,3);
 assert.equal(nakData.projects.filter(p=>p.built).length,3);
 for(const p of nakData.projects){
  assert.ok(p.source.startsWith('https://nak.kz/projects/'),p.name);
  assert.ok(p.image.startsWith('https://'),p.name);
  assert.equal(p.address.length,3,p.name);
  assert.ok(p.price>100000&&p.rooms.length&&p.completion.quarter>=1&&p.completion.quarter<=4,p.name);
 }
});

test('every NAK offer a development names exists, in all three languages',()=>{
 const ids=new Set(nakData.programs.map(p=>p.id));
 for(const p of nakData.projects)for(const id of p.programIds)assert.ok(ids.has(id),`${p.name}: ${id}`);
 for(const program of nakData.programs){
  assert.equal(program.facts.length,3,program.id);
  assert.ok(program.facts.every(list=>list.length===program.facts[0].length),program.id);
 }
});
