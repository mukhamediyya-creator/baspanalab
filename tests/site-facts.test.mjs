import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {SITE_FACTS} from '../web/src/core/site-facts.js';
import {deposits} from '../web/src/core/deposits.js';
import {OTHERS} from '../web/src/core/compare.js';

const json=path=>JSON.parse(readFileSync(new URL(path,import.meta.url),'utf8'));
test('the numbers the home page gives about the site are the real ones',()=>{
  const {projects}=json('../web/public/hub.json');
  assert.equal(SITE_FACTS.developments,projects.length);
  assert.equal(SITE_FACTS.developers,new Set(projects.map(p=>p.developer)).size);
  const {programs}=json('../web/public/mortgage-rules.json');
  assert.equal(SITE_FACTS.programmes,programs.length);
  // The sustainability fund runs 7-20-25 but is not a bank.
  const banks=new Set([...programs,...deposits].map(row=>row.bank));banks.delete('ҚФУ / КФУ');
  assert.equal(SITE_FACTS.banks,banks.size);
  assert.equal(SITE_FACTS.compared,OTHERS.length+1);
});
