import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {developerPage,projectPage,projectSlugs,isPromoted,promotedFirst,promotedNear,PROMOTED,similarTo,slugify} from '../web/src/core/hub.js';
const read=name=>JSON.parse(readFileSync(new URL('../web/public/'+name,import.meta.url)));
const {projects}=read('astana-projects.json'),hub=read('hub.json').projects;

test('every development and developer has its own plain address, whatever the order of the file',()=>{
  assert.equal(slugify('KÖKJIEK'),'kokjiek');assert.equal(slugify('Әулет Ұя'),'aulet-uya');
  const slugs=projectSlugs(projects),again=projectSlugs([...projects].reverse());
  assert.equal(new Set(slugs.values()).size,projects.length);
  for(const project of projects){assert.match(projectPage(project,slugs),/^\/(zhk|gbg)\/[a-z0-9-]+$/);assert.equal(again.get(project.id),slugs.get(project.id));assert.match(developerPage(project.developer),/^\/[a-z0-9/-]+$/)}
  const names=new Set(projects.map(project=>project.developer));
  assert.equal(new Set([...names].map(developerPage)).size,names.size);
});
test('GBG is pinned first and everything after it keeps its order',()=>{
  const list=promotedFirst(projects),own=projects.filter(isPromoted);
  assert.ok(own.length>=2);
  assert.deepEqual(list.slice(0,own.length),own);
  assert.deepEqual(list.slice(own.length),projects.filter(project=>!isPromoted(project)));
  // Every other development page has a GBG development to show above its own list.
  for(const project of projects)if(project.coordinates&&!isPromoted(project))assert.equal(promotedNear(project,projects).project.developer,PROMOTED);
});
test('the list of similar developments treats every company alike',()=>{
  for(const project of projects){
    const similar=similarTo(project,projects);
    assert.ok(similar.length<=4&&similar.every(({project:other,km})=>other.id!==project.id&&km<=6));
    // Renaming the companies must not change the list.
    const masked=projects.map(other=>({...other,developer:'x'}));
    assert.deepEqual(similarTo(masked.find(other=>other.id===project.id),masked).map(row=>row.project.id),similar.map(row=>row.project.id));
  }
});
test('the light catalogue matches the full one, with sane prices and sizes',()=>{
  const slugs=projectSlugs(projects);
  assert.deepEqual(hub.map(project=>project.id),projects.map(project=>project.id));
  for(const project of hub){
    assert.equal(project.slug,slugs.get(project.id));assert.ok(project.developer);assert.ok(project.site||project.source);
    assert.ok(project.price===null||(project.price>3e6&&project.price<2e9));
    for(const [rooms,price,least,most] of project.units){assert.ok(rooms>=1&&rooms<=8);assert.ok(price===null||(price>3e6&&price<2e9));assert.ok(least===null||least>10);assert.ok(most===null||most>=least)}
  }
});
