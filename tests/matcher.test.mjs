import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {MATCHER_DEFAULTS,annuityEstimate,matchMortgages,validateMatcherProfile} from '../public/matcher-engine.js';
import {matcherReason,renderMatcherResults} from '../public/matcher.js';
const rules=JSON.parse(readFileSync(new URL('../public/mortgage-rules.json',import.meta.url)));
const today=new Date('2026-12-09T12:00:00Z');
const profile=(extra={})=>({...MATCHER_DEFAULTS,income:1500000,debtPayments:0,age:30,downPayment:6000000,price:30000000,years:15,builtYear:2018,area:60,citizenship:'citizen',officialIncome6:'yes',...extra});
const run=p=>matchMortgages(p,rules,{today});
const get=(p,id)=>run(p).results.find(r=>r.id===id);
const has=(r,code)=>r.checks.some(c=>c.code===code);

test('empty, non-finite, string, fractional age, future year and zero income cannot produce matches',()=>{
 for(const p of [MATCHER_DEFAULTS,profile({income:0}),profile({income:Infinity}),profile({age:'30'}),profile({age:30.1}),profile({builtYear:2027}),profile({price:NaN}),profile({years:0})]){
  assert.equal(run(p).valid,false);assert.equal(run(p).results.length,0);
 }
});
test('zero interest and annuity reference payment',()=>{
 assert.equal(annuityEstimate(1200000,0,1).payment,100000);
 assert.ok(Math.abs(annuityEstimate(24000000,15,20).payment-316029.5006)<0.01);
 assert.throws(()=>annuityEstimate(10,-1,2));
});
test('7-20-25 is new-build only, current price caps are 30/25/20m, never 25/20/15m',()=>{
 assert.equal(get(profile({market:'resale'}),'72025').status,'ineligible');
 assert.ok(!has(get(profile({price:30000000}),'72025'),'priceCap'));
 assert.ok(has(get(profile({price:30000001}),'72025'),'priceCap'));
 assert.ok(has(get(profile({city:'karaganda',price:25000001}),'72025'),'priceCap'));
 assert.ok(has(get(profile({city:'kyzylorda',price:20000001}),'72025'),'priceCap'));
});
test('18-month history, outstanding mortgage and prior 7-20-25 participation are explicit checks',()=>{
 for(const patch of [{noHome18:'no'},{activeMortgage:'yes'},{previous72025:'yes'},{citizenship:'resident'}])assert.equal(get(profile(patch),'72025').status,'ineligible');
 const good=get(profile({noHome18:'yes',activeMortgage:'no',previous72025:'no'}),'72025');
 assert.equal(good.status,'conditional');assert.ok(has(good,'intake')); // Not a guarantee of available funding.
});
test('personal first-home declaration does not prove spouse history; no default unknown passes',()=>{
 assert.ok(has(get(profile({neverOwned:true,marital:'married'}),'72025'),'noHome18Unknown'));
 assert.ok(!has(get(profile({neverOwned:true,marital:'single'}),'72025'),'noHome18Unknown'));
 assert.equal(get(profile({citizenship:'unknown'}),'freedom-resale').status,'ineligible'); // market mismatch
 const r=get(profile({market:'resale',citizenship:'unknown'}),'freedom-resale');assert.equal(r.status,'conditional');assert.ok(has(r,'citizenOnlyUnknown'));
});
test('deposit is not double counted and 50% cash alone cannot unlock an Otbasy standard loan',()=>{
 const r=get(profile({downPayment:15000000}),'otbasy-standard');assert.equal(r.status,'conditional');assert.ok(has(r,'openDeposit'));assert.ok(has(r,'depositMonths'));
 assert.ok(validateMatcherProfile(profile({hasDeposit:true,depositBalance:15000001,downPayment:15000000}),today).some(e=>e.code==='includedFunds'));
 const full=get(profile({downPayment:15000000,hasDeposit:true,depositBalance:15000000,depositMonths:36,assessment:16,years:15}),'otbasy-standard');
 assert.equal(full.estimate.high.principal,15000000);assert.equal(full.estimate.high.rate,5);assert.equal(full.estimate.years,6);assert.ok(has(full,'assessmentTerm'));
 const high=get(profile({downPayment:15000000,hasDeposit:true,depositBalance:15000000,depositMonths:36,assessment:74,years:25}),'otbasy-standard');
 assert.equal(high.estimate.high.rate,3.5);assert.equal(high.estimate.years,25);
});
test('shortfall uses actual available funds; never labels a small deposit eligible',()=>{
 const r=get(profile({downPayment:5500000}),'bcc-standard');assert.equal(r.shortfall,500000);assert.equal(r.minDown,6000000);assert.equal(r.status,'conditional');
});
test('debt ratio includes existing debts; equality at 50% passes and above fails',()=>{
 const base=profile({market:'resale'}),monthly=get(base,'freedom-resale').estimate.high.payment;
 const equality=get({...base,income:(monthly+100000)*2,debtPayments:100000},'freedom-resale');assert.ok(!has(equality,'debtRatio'));assert.equal(equality.status,'eligible');
 const over=get({...base,income:(monthly+100000)*2-1,debtPayments:100000},'freedom-resale');assert.equal(over.status,'ineligible');assert.ok(has(over,'debtRatio'));
});
test('hard market/year/area/city restrictions and maturity limits',()=>{
 for(const patch of [{builtYear:1964},{area:28},{city:'petropavl'},{propertyKind:'house'}])assert.equal(get(profile({market:'resale',...patch}),'freedom-resale').status,'ineligible');
 assert.ok(has(get(profile({market:'resale',area:null}),'freedom-resale'),'areaUnknown'));
 const shorter=get(profile({age:60,years:20}),'bcc-standard');assert.equal(shorter.years,8);assert.equal(shorter.status,'conditional');assert.ok(has(shorter,'ageTerm'));
 assert.equal(get(profile({age:68}),'bcc-standard').status,'ineligible');
});
test('no fake annuity or affordability approval for staged deposit-linked products',()=>{
 for(const id of ['otau','nauryz','askeri-preliminary','askeri-interim','umai']){
  const r=get(profile({market:'resale',city:'other',settlement:'rural',hasDeposit:true,depositBalance:5000000,noHome60:'yes',housingPayments:'yes',gender:'female',householdIncome:1000000,income:900000}),id);
  assert.equal(r.estimate,null);assert.notEqual(r.status,'eligible');assert.ok(has(r,'stagedPayment'));
 }
});
test('Nauryz finishing, family history, regional resale and Umai income/gender are considered',()=>{
 assert.equal(get(profile({market:'new',finished:'yes'}),'nauryz').downPercent,10);
 assert.equal(get(profile({finished:'unknown'}),'nauryz').downPercent,20);
 assert.equal(get(profile({market:'resale',city:'almaty'}),'otau').status,'ineligible');
 assert.equal(get(profile({noHome60:'no'}),'otau').status,'ineligible');
 assert.equal(get(profile({gender:'male'}),'umai').status,'ineligible');
 assert.ok(has(get(profile({gender:'female',householdIncome:1500000}),'umai'),'householdIncomeCap'));
 assert.ok(has(get(profile({gender:'female',income:900000,householdIncome:null}),'umai'),'householdIncomeUnknown'));
 assert.ok(has(get(profile({gender:'female',income:1500000,householdIncome:null}),'umai'),'householdIncomeCap'));
});
test('military/public employment alone is insufficient, and marital/child status alone never rejects commercial products',()=>{
 const military=get(profile({military:true,housingPayments:'no',market:'resale'}),'askeri-preliminary');assert.equal(military.status,'ineligible');assert.ok(has(military,'housingPayments'));
 for(const marital of ['single','married','singleParent'])assert.equal(get(profile({market:'resale',marital,children:2,civilServant:true,youngSpecialist:true}),'freedom-resale').status,'eligible');
});
test('stale source rules cannot produce a green match and evaluate without mutation',()=>{
 const p=profile({market:'resale'}),before=JSON.stringify(p),beforeRules=JSON.stringify(rules);
 const result=matchMortgages(p,rules,{today:new Date('2027-05-01')});assert.equal(result.groups.eligible.length,0);assert.ok(result.stale);
 assert.equal(JSON.stringify(p),before);assert.equal(JSON.stringify(rules),beforeRules);
});
test('all visible explanations exist in all 3 languages, sources and structured JSON are valid',()=>{
 const seen=new Set();
 for(const programme of rules.programs){assert.equal(programme.sources.length>0,true);for(const s of programme.sources)assert.equal(new URL(s.url).protocol,'https:');}
 const variations=[profile(),profile({market:'resale',area:null,builtYear:null}),profile({price:90000000,downPayment:2000000,age:60,income:300000}),profile({hasDeposit:true,depositBalance:1000000,depositMonths:12,assessment:10,gender:'female',marital:'married'}),profile({citizenship:'other',noHome18:'no',noHome60:'no',officialIncome6:'no',activeMortgage:'yes',previous72025:'yes'}),profile({market:'resale',city:'other',settlement:'rural',gender:'male',housingPayments:'no'}),profile({age:18,years:1,price:20000000,downPayment:19000000,hasDeposit:true,depositBalance:15000000,depositMonths:36,assessment:74})];
 for(const p of variations)for(const r of run(p).results)for(const check of r.checks){seen.add(check.code);for(const lang of ['kk','ru','en']){const text=matcherReason(check,lang);assert.ok(!text.includes('{')&&!text.includes('NaN'));if(check.kind!=='pass')assert.ok(text!==({kk:'Банктің жеке кестесі қажет',ru:'Нужен индивидуальный график банка',en:'Bank-specific schedule required'})[lang],check.code);}}
 for(const lang of ['kk','ru','en']){const html=renderMatcherResults({profile:profile({market:'resale'}),lang,rules,evaluated:true});assert.ok(html.includes('data-match-program="bcc-standard"'));assert.ok(!html.includes('undefined'));}
 assert.ok(seen.size>35);
});
