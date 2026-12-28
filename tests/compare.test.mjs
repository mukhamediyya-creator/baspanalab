import test from 'node:test';
import assert from 'node:assert/strict';
import {COMPARE_LIMIT,toggleChoice} from '../web/src/core/compare.js';

test('a development is picked and unpicked, and no more than the limit fit',()=>{
 assert.deepEqual(toggleChoice([],'gbg:OZAT'),['gbg:OZAT']);
 assert.deepEqual(toggleChoice(['gbg:OZAT','nak:Ansau'],'gbg:OZAT'),['nak:Ansau']);
 const full=Array.from({length:COMPARE_LIMIT},(_,i)=>'nak:'+i);
 assert.equal(toggleChoice(full,'nak:more'),full);
 assert.equal(toggleChoice(full,'nak:0').length,COMPARE_LIMIT-1);
});
