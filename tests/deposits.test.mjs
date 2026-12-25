import test from 'node:test';
import assert from 'node:assert/strict';
import {deposits,STATE_PREMIUM} from '../web/src/core/deposits.js';
import {savings} from '../web/src/core/finance.js';
import {companyMark} from '../web/src/core/companies.js';

test('nominal and effective rates agree, every bank has a logo and an https source',()=>{
  for(const d of deposits){
    if(d.effective)assert.ok(Math.abs(((1+d.rate/1200)**12-1)*100-d.effective)<.1,d.id);
    assert.ok(companyMark(d.bank),d.id);assert.ok(d.url.startsWith('https://'));
  }
});
test('state premium: 20% of the year, capped, and absent for ordinary deposits',()=>{
  const v={monthly:50000,initial:0,years:1,rate:2},plain=savings(v),with_=savings(v,STATE_PREMIUM);
  assert.equal(with_.premium,120000);assert.equal(plain.premium,0);
  assert.ok(Math.abs(with_.balance-plain.balance-120000)<1e-6);
  assert.equal(savings({...v,monthly:500000,years:3},STATE_PREMIUM).premium,519000);
  const first=savings({...v,initial:100000},STATE_PREMIUM);assert.equal(first.premium,140000);
});
