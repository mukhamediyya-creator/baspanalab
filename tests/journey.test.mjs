import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {computeJourney,journeyValid} from '../public/journey.js';

const rules=JSON.parse(readFileSync(new URL('../public/mortgage-rules.json',import.meta.url),'utf8'));
const today=new Date(rules.verifiedAt+'T12:00:00Z');
const base={income:600000,savings:6000000,city:'astana',age:30,marital:'single'};

test('journey rejects incomplete or invalid input',()=>{
  assert.equal(journeyValid(base),true);
  assert.equal(journeyValid({...base,income:null}),false);
  assert.equal(journeyValid({...base,age:17}),false);
  assert.equal(journeyValid({...base,age:30.5}),false);
  assert.equal(journeyValid({...base,city:'nowhere'}),false);
  assert.equal(journeyValid({...base,savings:-1}),false);
  assert.equal(computeJourney({...base,income:null},rules,{today}).valid,false);
});

test('best option keeps the payment within the planning ratio and the price above savings',()=>{
  const r=computeJourney(base,rules,{today});
  assert.equal(r.valid,true);
  assert.ok(r.best,'expected at least one usable programme');
  for(const o of r.options){
    assert.ok(o.price>base.savings);
    assert.ok(o.price%100000===0);
    const est=o.result.estimate;
    if(est)assert.ok(est.high.payment<=base.income*rules.planningDebtRatio+1,'payment above 50% of income');
  }
  assert.ok(r.usable.every(o=>o.result.status!=='ineligible'));
});

test('usable options list eligible before conditional',()=>{
  const r=computeJourney(base,rules,{today});
  const order=r.usable.map(o=>o.result.status);
  const firstConditional=order.indexOf('conditional');
  if(firstConditional>=0)assert.ok(order.slice(firstConditional).every(s=>s==='conditional'));
});

test('tiny savings and income yield no price above savings errors',()=>{
  const r=computeJourney({income:1,savings:0,city:'almaty',age:25,marital:'single'},rules,{today});
  assert.equal(r.valid,true);
  for(const o of r.options)assert.ok(o.price>0);
});
