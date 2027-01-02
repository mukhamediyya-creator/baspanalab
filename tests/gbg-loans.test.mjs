import test from 'node:test';
import assert from 'node:assert/strict';
import {calculate,easiest,LOANS,ownNeeded} from '../web/src/core/gbg-loans.js';
const near=(value,expected,tolerance,text)=>assert.ok(Math.abs(value-expected)<=tolerance,`${text}: ${Math.round(value)} instead of ${expected}`);
const ask=(price,kind,years,own=0,city='astana')=>calculate({price,own,years,kind,city});

test('Nauryz for 19 years repeats the tables Otbasy Bank publishes',()=>{
  // price, programme, first 8 years, next 11 years, total overpaid
  for(const [price,kind,first,second,overpaid] of [
    [15e6,'social',126500,58500,7861483],[15e6,'standard',151500,58500,10261483],
    [20e6,'social',168700,81700,10969408],[20e6,'standard',202000,81700,14169408],
    [30e6,'social',253000,128000,17185259],[30e6,'standard',303000,128000,21985259],
    [36e6,'social',303600,155827,20914769],[36e6,'standard',363600,155827,26674769],
    [40e6,'askeri',404000,171878,32968344],[50e6,'askeri',505000,217767,41281230],[70e6,'askeri',707000,309545,57907003]
  ]){
    const result=ask(price,kind,19);
    near(result.first,first,50,'first stage');near(result.second,second,50,'second stage');near(result.overpaid,overpaid,price*.0006,'overpaid');
    assert.deepEqual([result.firstYears,result.laterYears,result.own],[8,11,price*.2]);
  }
});
test('Svoi dom charges interest on the whole price first, then half is paid off',()=>{
  const result=ask(100e6,'svoi50',11);
  near(result.first,708333,1,'8.5% of 100 million');assert.deepEqual([result.firstYears,result.laterYears],[3,8]);
  near(result.second,50e6*.00375/(1-1.00375**-96),1,'50 million at 4.5% for 8 years');
  // Krisha.kz, 2022: after about 26 months the remaining half of 20 million went at 4.8% for 7 years, 132 thousand a month.
  const second=ask(20e6,'svoi50',10).second;assert.ok(second>130000&&second<142000,second);
  // GBG lends for up to 25 years; the longer the term, the longer the starting rate lasts.
  let wait=0;for(let years=8;years<=25;years++){const plan=ask(50e6,'svoi50',years);assert.equal(plan.firstYears+plan.laterYears,years);assert.ok(plan.firstYears>=wait);wait=plan.firstYears}
});
test('a flat for 100 million under every programme GBG lists',()=>{
  assert.equal(ownNeeded(100e6,'svoi50','astana'),50e6);assert.equal(ownNeeded(100e6,'svoi30','astana'),30e6);
  near(ownNeeded(100e6,'askeri','astana'),36e6,1,'80 million at most');near(ownNeeded(100e6,'standard','astana'),71.2e6,1,'36 million at most');
  const thirty=ask(100e6,'svoi30',15);assert.equal(thirty.credit,70e6);near(thirty.first,708333,1,'payment');
  assert.equal(thirty.overpaid,null);assert.equal(thirty.total,null);
  assert.equal(easiest(100e6,['social','standard','askeri','svoi50'],'astana'),'svoi50');
  assert.equal(easiest(100e6,['standard','svoi30','svoi50'],'astana'),'svoi30');
  assert.equal(easiest(20e6,['social','standard','askeri','svoi30'],'astana'),'standard');
});
test('more own money, a smaller loan; too little is raised to the minimum; terms stay within the programme',()=>{
  for(const kind of Object.keys(LOANS)){
    const base=ask(30e6,kind,15),more=ask(30e6,kind,15,20e6),all=ask(30e6,kind,15,40e6);
    assert.ok(more.first<base.first&&more.second<base.second&&more.credit===10e6);
    assert.deepEqual([all.credit,all.first,all.second,all.own],[0,0,0,30e6]);
    assert.equal(ask(30e6,kind,15,1).own,ownNeeded(30e6,kind,'astana'));
    assert.equal(ask(30e6,kind,1).years,LOANS[kind].years[0]);assert.equal(ask(30e6,kind,50).years,LOANS[kind].years[1]);
    // A longer term never raises the second payment within one length of the first stage.
    for(let years=LOANS[kind].years[0]+1;years<=LOANS[kind].years[1];years++){
      const a=ask(30e6,kind,years-1),b=ask(30e6,kind,years);if(a.firstYears===b.firstYears)assert.ok(b.second<a.second);
      if(!LOANS[kind].open)near(b.total-b.overpaid,30e6,1,'total and overpaid agree');
    }
  }
});
