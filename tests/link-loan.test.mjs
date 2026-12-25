import test from 'node:test';
import assert from 'node:assert/strict';
import {linkLoan,mortgage} from '../web/src/core/finance.js';
const base={deposit:6000000,rate:15,years:20};
const near=(a,b,e=1)=>assert.ok(Math.abs(a-b)<e,`${a} vs ${b}`);

test('payment and price are two ends of the same loan',()=>{
  const a=linkLoan({...base,monthly:250000},'monthly');
  near(a.price,24985569);
  near(linkLoan({...base,price:a.price},'price').monthly,250000,.01);
  near(mortgage({price:a.price,down:a.down,rate:15,years:20}).payment,250000,.01);
});
test('matches the old calculator for a 30M home with 20% down',()=>near(linkLoan({...base,price:30000000},'price').monthly,316029));
test('zero rate, full cash purchase and a price below the deposit',()=>{
  near(linkLoan({deposit:0,rate:0,years:10,monthly:100000},'monthly').price,12000000);
  const cash=linkLoan({...base,price:6000000},'price');assert.equal(cash.monthly,0);assert.equal(cash.down,100);
  assert.ok(Number.isNaN(linkLoan({...base,price:5000000},'price').monthly));
});
