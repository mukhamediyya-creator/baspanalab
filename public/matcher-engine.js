// Pure pre-screening functions. No DOM, network, storage, or bank approval decisions.
export const MATCHER_DEFAULTS = Object.freeze({
 income:null,debtPayments:0,age:null,marital:'single',children:0,gender:'unspecified',
 downPayment:null,price:null,years:20,market:'new',finished:'unknown',propertyKind:'apartment',
 builtYear:null,area:null,city:'almaty',settlement:'city',citizenship:'unknown',officialIncome6:'unknown',
 neverOwned:false,noHome18:'unknown',noHome60:'unknown',activeMortgage:'unknown',previous72025:'unknown',
 hasDeposit:false,depositMonths:null,depositBalance:null,assessment:null,householdIncome:null,
 military:false,civilServant:false,budgetWorker:false,youngSpecialist:false,housingPayments:'unknown',
 socialQueue:false,partnerProperty:'unknown'
});
export const MATCHER_CITIES = [
 ['almaty','Алматы','Алматы','Almaty'],['astana','Астана','Астана','Astana'],['shymkent','Шымкент','Шымкент','Shymkent'],
 ['kyzylorda','Қызылорда','Кызылорда','Kyzylorda'],['aktau','Ақтау','Актау','Aktau'],['atyrau','Атырау','Атырау','Atyrau'],
 ['karaganda','Қарағанды','Караганда','Karaganda'],['aktobe','Ақтөбе','Актобе','Aktobe'],['oskemen','Өскемен','Усть-Каменогорск','Oskemen'],
 ['oral','Орал','Уральск','Oral'],['taraz','Тараз','Тараз','Taraz'],['taldykorgan','Талдықорған','Талдыкорган','Taldykorgan'],
 ['kostanay','Қостанай','Костанай','Kostanay'],['kokshetau','Көкшетау','Кокшетау','Kokshetau'],['pavlodar','Павлодар','Павлодар','Pavlodar'],
 ['semey','Семей','Семей','Semey'],['petropavl','Петропавл','Петропавловск','Petropavl'],['turkistan','Түркістан','Туркестан','Turkistan'],
 ['zhezkazgan','Жезқазған','Жезказган','Zhezkazgan'],['konaev','Қонаев','Конаев','Konaev'],['other','Басқа елді мекен','Другой населенный пункт','Other settlement']
];
const numeric = {
 income:[1,1e9,false,true],debtPayments:[0,1e9,false,true],age:[18,100,true,true],children:[0,30,true,true],
 downPayment:[0,1e11,false,true],price:[1,1e11,false,true],years:[1,50,true,true],
 builtYear:[1800,3000,true,false],area:[1,10000,false,false],depositMonths:[0,1200,true,false],
 depositBalance:[0,1e11,false,false],assessment:[0,10000,false,false],householdIncome:[1,1e9,false,false]
};
const enums = {
 marital:['single','married','singleParent'],gender:['unspecified','female','male'],market:['new','resale'],
 finished:['unknown','yes','no'],propertyKind:['apartment','house'],city:MATCHER_CITIES.map(c=>c[0]),
 settlement:['city','mono','rural','district'],citizenship:['unknown','citizen','kandas','resident','other'],
 officialIncome6:['unknown','yes','no'],noHome18:['unknown','yes','no'],noHome60:['unknown','yes','no'],
 activeMortgage:['unknown','yes','no'],previous72025:['unknown','yes','no'],housingPayments:['unknown','yes','no'],
 partnerProperty:['unknown','yes','no']
};
const bools=['neverOwned','hasDeposit','military','civilServant','budgetWorker','youngSpecialist','socialQueue'];
export function validateMatcherProfile(profile, today = new Date()) {
 const errors=[];
 if(!profile||typeof profile!=='object'||Array.isArray(profile))return [{field:'profile',code:'invalid'}];
 for(const [field,[min,max,integer,required]] of Object.entries(numeric)){
  const value=profile[field];
  if(value===null||value===undefined){if(required)errors.push({field,code:'required'});continue;}
  if(typeof value!=='number'||!Number.isFinite(value)||value<min||value>max||(integer&&!Number.isInteger(value)))errors.push({field,code:'invalid'});
 }
 for(const [field,values] of Object.entries(enums))if(!values.includes(profile[field]))errors.push({field,code:'invalid'});
 for(const field of bools)if(typeof profile[field]!=='boolean')errors.push({field,code:'invalid'});
 if(Number.isFinite(profile.builtYear)&&profile.builtYear>today.getUTCFullYear())errors.push({field:'builtYear',code:'futureYear'});
 if(Number.isFinite(profile.price)&&Number.isFinite(profile.downPayment)&&profile.downPayment>=profile.price)errors.push({field:'downPayment',code:'noLoan'});
 if(profile.hasDeposit&&Number.isFinite(profile.depositBalance)&&Number.isFinite(profile.downPayment)&&profile.depositBalance>profile.downPayment)errors.push({field:'depositBalance',code:'includedFunds'});
 if(Number.isFinite(profile.householdIncome)&&Number.isFinite(profile.income)&&profile.householdIncome<profile.income)errors.push({field:'householdIncome',code:'householdIncome'});
 if(profile.noHome60==='yes'&&profile.noHome18==='no')errors.push({field:'noHome60',code:'historyConflict'});
 if(profile.neverOwned&&profile.marital!=='married'&&(profile.noHome18==='no'||profile.noHome60==='no'))errors.push({field:'neverOwned',code:'historyConflict'});
 return errors;
}
export function annuityEstimate(principal,rate,years){
 if(![principal,rate,years].every(v=>typeof v==='number'&&Number.isFinite(v))||principal<=0||rate<0||years<=0)throw new RangeError('Invalid annuity inputs');
 const months=Math.round(years*12),monthlyRate=rate/1200;
 const payment=monthlyRate===0?principal/months:principal*monthlyRate/-Math.expm1(-months*Math.log1p(monthlyRate));
 return {principal,months,years,rate,payment,interest:Math.max(0,payment*months-principal),loanPayments:payment*months};
}
const byCity=(map,city)=>map?.[city]??map?.default??null;
const unknown=v=>v==null||v==='unknown'||v==='unspecified';
export function matchMortgages(profile, rules, {today=new Date()}={}) {
 const errors=validateMatcherProfile(profile,today);
 if(errors.length)return {valid:false,errors,results:[],groups:{eligible:[],conditional:[],ineligible:[]}};
 if(!rules||rules.schemaVersion!==1||!Array.isArray(rules.programs)||rules.planningDebtRatio!==0.5)throw new Error('Unsupported mortgage rules');
 const p={...profile};
 // A personal "never owned" answer cannot establish a spouse's ownership history.
 if(p.neverOwned&&p.marital!=='married'){
  if(p.noHome18==='unknown')p.noHome18='yes';
  if(p.noHome60==='unknown')p.noHome60='yes';
 }
 if(!p.hasDeposit){p.depositBalance=0;p.depositMonths=0;p.assessment=0;}
 const ageDays=(today.getTime()-Date.parse(rules.verifiedAt+'T00:00:00Z'))/86400000;
 const stale=!Number.isFinite(ageDays)||ageDays>rules.reviewAfterDays||ageDays< -1;
 const availablePayment=Math.max(0,p.income*rules.planningDebtRatio-p.debtPayments);
 const results=rules.programs.map(program=>{
  const checks=[];
  const add=(code,kind='conditional',params={})=>{if(!checks.some(r=>r.code===code))checks.push({code,kind,params});};
  const passed=code=>add(code,'pass');
  if(stale)add('staleRules');
  if(p.age<program.minAge)add('ageMin','ineligible',{age:program.minAge});else passed('ageStartPass');
  if(program.maxAgeAtApplication&&p.age>program.maxAgeAtApplication)add('ageMax','ineligible',{age:program.maxAgeAtApplication});
  if(program.ageRequiresBankCheck)add('ageBankCheck');
  let years=Math.min(p.years,program.maxYears);
  if(years<p.years)add('shorterTerm','conditional',{years});
  if(program.maxAgeAtMaturity){
   const ageTerm=program.maxAgeAtMaturity-p.age;
   if(ageTerm<program.minYears)add('ageMaturity','ineligible',{age:program.maxAgeAtMaturity});
   else if(years>ageTerm){years=ageTerm;add('ageTerm','conditional',{years,age:program.maxAgeAtMaturity});}
  }
  if(p.years<program.minYears)add('termMin','ineligible',{years:program.minYears});
  if(!program.markets.includes(p.market))add(p.market==='resale'?'newOnly':'resaleOnly','ineligible');else passed('marketPass');
  if(!program.propertyKinds.includes(p.propertyKind))add('apartmentOnly','ineligible');
  if(program.secondaryOutsideRegionalCentres&&p.market==='resale'){
   if(p.city!=='other'||!program.secondaryOutsideRegionalCentres.includes(p.settlement))add('secondaryLocation','ineligible');
   else add('secondaryQuota');
  }
  if(program.cities&&!program.cities.includes(p.city))add('cityNotListed','ineligible');
  if(program.minBuiltYear){
   if(p.builtYear===null)add('builtYearUnknown');
   else if(p.builtYear<program.minBuiltYear)add('builtYearMin','ineligible',{year:program.minBuiltYear});
   else passed('builtYearPass');
  }
  if(program.minArea){
   if(p.area===null)add('areaUnknown');
   else if(p.area<program.minArea)add('areaMin','ineligible',{area:program.minArea});
   else passed('areaPass');
  }
  for(const req of program.requirements||[]){
   const value=p[req.field],allowed=Array.isArray(req.value)?req.value:[req.value];
   if(unknown(value))add(req.reason+'Unknown');
   else if(!allowed.includes(value))add(req.reason,req.severity||'ineligible');
   else passed(req.reason+'Pass');
  }
  let downPercent=program.downPercentByCity?.[p.city]??program.downPercent;
  if(program.finishedNewDownPercent&&p.market==='new'){
   if(p.finished==='yes')downPercent=program.finishedNewDownPercent;
   else if(p.finished==='unknown')add('finishUnknown');
  }
  if(program.downBasisNeedsConfirmation)add('downBasis');
  const minDown=Math.ceil(p.price*downPercent/100);
  const shortfall=Math.max(0,minDown-p.downPayment);
  if(shortfall>0)add('downShortfall','conditional',{amount:shortfall,required:minDown});else passed('downPass');
  const priceLimit=byCity(program.maxPriceByCity,p.city);
  if(priceLimit&&p.price>priceLimit&&(!program.priceCapUntilDownPercent||p.downPayment/p.price*100<program.priceCapUntilDownPercent)){
   add('priceCap','conditional',{limit:priceLimit,amount:p.price-priceLimit});
   if(program.priceCapUntilDownPercent)add('higherDownRemovesCap','conditional',{amount:Math.max(0,Math.ceil(p.price*program.priceCapUntilDownPercent/100)-p.downPayment),percent:program.priceCapUntilDownPercent});
  }
  const principal=p.price-p.downPayment;
  const maxLoan=byCity(program.maxLoanByCity,p.city)??program.maxLoan;
  if(maxLoan&&principal>maxLoan)add('loanCap','conditional',{amount:principal-maxLoan,limit:maxLoan});
  if(maxLoan&&program.model==='staged'&&p.price>maxLoan&&principal<=maxLoan)add('stagedLoanCap','conditional',{limit:maxLoan});
  if(program.minLoan&&principal<program.minLoan)add('loanMin','ineligible',{amount:program.minLoan});
  if(program.deposit){
   if(!p.hasDeposit)add('openDeposit');
   const minBalance=Math.max(program.deposit.minBalance??0,Math.ceil(p.price*(program.deposit.minBalanceRatio??0)));
   if(p.depositBalance===null)add('depositBalanceUnknown');
   else if(p.depositBalance<minBalance)add('depositShortfall','conditional',{amount:minBalance-p.depositBalance,required:minBalance});
   if(program.deposit.minMonths){
    if(p.depositMonths===null)add('depositAgeUnknown');
    else if(p.depositMonths<program.deposit.minMonths)add('depositMonths','conditional',{months:program.deposit.minMonths-p.depositMonths});
   }
   if(program.deposit.minAssessment){
    if(p.assessment===null)add('assessmentUnknown');
    else if(p.assessment<program.deposit.minAssessment)add('assessmentLow','conditional',{score:program.deposit.minAssessment});
   }
  }
  if(program.householdIncomeCap){
   // Being unmarried does not establish the income of the whole household.
   const householdIncome=p.householdIncome;
   if(householdIncome===null&&p.income<=program.householdIncomeCap)add('householdIncomeUnknown');
   else if(householdIncome===null&&p.income>program.householdIncomeCap)add('householdIncomeCap','ineligible',{amount:program.householdIncomeCap});
   else if(householdIncome>program.householdIncomeCap)add('householdIncomeCap','ineligible',{amount:program.householdIncomeCap});
  }
  let minRate=program.rate.min,maxRate=program.rate.max;
  if(program.rate.social&&p.socialQueue){minRate=maxRate=program.rate.social;add('socialDocument');}
  if(program.rate.assessmentTiers){
   const tier=program.rate.assessmentTiers.filter(([score])=>Number.isFinite(p.assessment)&&p.assessment>=score).at(-1);
   if(tier){minRate=maxRate=tier[1];if(years>tier[2]){years=tier[2];add('assessmentTerm','conditional',{years,score:p.assessment});}}
   else {years=Math.min(years,6);minRate=maxRate=5;add('assessmentSchedule');}
  }
  if(program.availability==='competitive')add('competitive');
  if(program.availability==='check_intake')add('intake');
  if(program.availability==='bank_quote')add('bankQuote');
  let estimate=null;
  if(program.model==='annuity'&&years>=program.minYears){
   const low=annuityEstimate(principal,minRate,years),high=annuityEstimate(principal,maxRate,years);
   estimate={low,high,years,downPayment:p.downPayment,minRate,maxRate,
    debtRatio:(high.payment+p.debtPayments)/p.income,minimumIncome:(high.payment+p.debtPayments)/rules.planningDebtRatio,
    // Cash needed beyond the deposit, excluding unknown valuation/notary costs.
    publishedFees:program.fees?{...program.fees}:null};
   const requiredExtraDown=Math.ceil(Math.max(0,principal-availablePayment/(high.payment/principal)));
   if(estimate.debtRatio>rules.planningDebtRatio+1e-10)add('debtRatio','ineligible',{percent:estimate.debtRatio*100,income:Math.ceil(estimate.minimumIncome),extraDown:requiredExtraDown});
   else passed('debtPass');
  }else add('stagedPayment');
  if(p.city==='other'&&program.maxPriceByCity)add('locationLimit');
  const status=checks.some(c=>c.kind==='ineligible')?'ineligible':checks.some(c=>c.kind==='conditional')?'conditional':'eligible';
  return {id:program.id,program,status,checks,estimate,minDown,downPercent,shortfall,requestedYears:p.years,years};
 });
 const groups={eligible:[],conditional:[],ineligible:[]};
 for(const result of results)groups[result.status].push(result);
 // Compare costs only inside comparable fixed-rate calculations and at the entered/capped term.
 for(const group of Object.values(groups))group.sort((a,b)=>(a.estimate?.high.interest??Infinity)-(b.estimate?.high.interest??Infinity)||a.id.localeCompare(b.id));
 return {valid:true,errors:[],results,groups,availablePayment,version:rules.version,stale};
}
