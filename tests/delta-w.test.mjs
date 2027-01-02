import test from 'node:test';
import assert from 'node:assert/strict';
import {buyOrRent,deltaW,deltaWValid,breakEvenGrowth,breakEvenRate,DELTA_DEFAULTS} from '../web/src/core/delta-w.js';

const m=v=>Math.round(v/1e3)/1e3; // million, 3 decimals
test('base scenario reproduces the research paper numbers',()=>{
  const r=deltaW(DELTA_DEFAULTS);
  assert.equal(Math.round(r.payment),358134);
  assert.equal(m(r.value),58.64);
  assert.equal(m(r.debt),23.066);
  assert.equal(m(r.fundB),30.895);
  assert.equal(m(r.equity),34.402);
  assert.equal(m(r.buy),65.297);
  assert.equal(m(r.rent),77.844);
  assert.equal(Math.round(r.delta/1e4)/100,-12.55);
  assert.equal(r.shortfall,null);
});
test('break-even growth and rate match the paper',()=>{
  assert.ok(Math.abs(breakEvenGrowth(DELTA_DEFAULTS)-7.212)<0.001);
  assert.ok(Math.abs(breakEvenRate(DELTA_DEFAULTS)-11.247)<0.001);
});
test('sensitivity table of the paper (mortgage rate)',()=>{
  const exp={8:14.10,10:5.52,12:-3.39,14:-12.55,16:-21.90};
  for(const [rate,dw] of Object.entries(exp))assert.equal(Math.round(deltaW({...DELTA_DEFAULTS,rate:Number(rate)}).delta/1e4)/100,dw);
});
test('zero-rate mortgage and zero deposit identities',()=>{
  const z=deltaW({...DELTA_DEFAULTS,rate:0});
  assert.ok(Math.abs(z.payment-36e6*0.8/240)<1e-6);
  const d0=deltaW({...DELTA_DEFAULTS,deposit:0});
  let s=0;for(let t=1;t<=120;t++)s+=Math.max(0,550000-200000*1.06**((t-1)/12));
  assert.ok(Math.abs(d0.rent-(36e6*0.21+s))<1e-3);
});
test('full repayment leaves no debt and budget shortfall is reported',()=>{
  const full=deltaW({...DELTA_DEFAULTS,horizon:20});
  assert.ok(full.debt<1e-3);
  const tight=deltaW({...DELTA_DEFAULTS,budget:300000});
  assert.equal(tight.shortfall,1);
});
test('validation rejects empty and out-of-range inputs',()=>{
  assert.deepEqual(deltaWValid(DELTA_DEFAULTS),[]);
  assert.ok(deltaWValid({...DELTA_DEFAULTS,price:NaN}).includes('price'));
  assert.ok(deltaWValid({...DELTA_DEFAULTS,horizon:2.5}).length>0);
  assert.ok(deltaWValid({...DELTA_DEFAULTS,rate:-1}).includes('rate'));
});
test('without a budget the difference is the one any sufficient budget gives',()=>{
  const fixed=deltaW(DELTA_DEFAULTS),free=deltaW({...DELTA_DEFAULTS,budget:null});
  assert.ok(Math.abs(fixed.delta-free.delta)<1e-3);
  assert.equal(free.shortfall,null);
});
test('payments stop once the loan is repaid',()=>{
  const r=deltaW({...DELTA_DEFAULTS,years:5,horizon:10,budget:null});
  assert.equal(r.debt,0);
  assert.ok(Math.abs(r.paidBuy-(36e6*0.2+r.payment*60))<1);
});
test('the page calculation takes its numbers from the loan and the rent',()=>{
  const d=DELTA_DEFAULTS,r=buyOrRent({price:d.price,down:d.downPct,rate:d.rate,years:d.years},
    {monthly:d.rent,growth:d.rentGrowth,years:d.horizon,deposit:d.deposit,priceGrowth:d.priceGrowth});
  assert.equal(Math.round(r.delta/1e4)/100,-12.55);
  assert.ok(Math.abs(r.breakEven-7.212)<0.001);
});
