import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync} from 'node:fs';
import {gbgData} from '../web/src/core/gbg-data.js';
import {gbgDetails} from '../web/src/core/gbg-details.js';
import {PAGES} from '../worker/pages.js';

test('every GBG development with a page of its own can be opened, shared and shown',()=>{
 for(const [slug,{name}] of Object.entries(gbgDetails)){
  assert.ok(PAGES['/gbg/'+slug],slug+' has no search and link preview text');
  for(const width of [800,1600])assert.ok(existsSync(new URL(`../web/public/renders/${slug}/facade-1-${width}.webp`,import.meta.url)),slug+' has no cover');
  assert.ok(gbgData.projects.some(project=>project.name===name),name+' is not in the list');
 }
});
test('GBG developments stand only in cities the site can name',()=>{
 for(const {name,city} of gbgData.projects)assert.ok(['astana','almaty','shymkent'].includes(city),name);
});
