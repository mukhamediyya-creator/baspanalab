import {MATCHER_DEFAULTS,MATCHER_CITIES,validateMatcherProfile} from '/matcher-engine.js';
import {renderMatcher,renderMatcherResults,displayMatcherErrors,mt} from '/matcher.js';
import {renderAstanaMap,mountAstanaMap,setAstanaBudget} from '/astana-map.js';
import {renderDashboard} from '/dashboard.js?v=gbg-company';
import {banks,bankById,bankPreset} from '/banks.js';
import {renderGBG} from '/gbg.js';
import {renderLegal} from '/legal.js';
import {renderBudgetExtras,cityAreas,homeCaption} from '/budget-extras.js';
import {mountHome3d} from '/home3d.js';
import {DELTA_DEFAULTS,renderDeltaW,renderDeltaWResult} from '/delta-w.js';
import {account,loadAccount,applyProfile,renderAccount,initAccount} from '/account.js';
import {initMoney,raw} from '/money.js';
import {logo,bankLogo} from '/logos.js';
import {deposits,depositById,DEPOSITS_CHECKED,STATE_PREMIUM} from '/deposits.js';
import {messages, legacy} from '/i18n.js';
import {mortgage, rentComparison, savings, linkLoan} from '/finance.js';

const routes = {
  dashboard: "/",
  matcher:'/matcher', mortgage: '/calculator', rent: '/rent', savings: '/savings', budget: '/budget',
  astana:'/astana-map', gbg: '/gbg', listings: '/listings', prices: '/prices', catalog: '/developers', scenarios: '/scenarios', privacyPolicy:'/privacy', terms:'/terms', account:'/account'
};
const icons = {account:'user-circle',astana:'map-alt',matcher:'filter-alt',dashboard:"grid-alt",gbg:'buildings',mortgage:'home-alt-2',rent:'transfer-alt',savings:'wallet-alt',budget:'slider-alt',listings:'search-alt',prices:'bar-chart-alt-2',catalog:'buildings',scenarios:'bookmark'};
const defaults = {
  matcher: structuredClone(MATCHER_DEFAULTS),
  mortgage: {price:60000000,down:20,rate:15,years:20,builtYear:null,bankId:'manual'},
  rent: {monthly:180000,years:10,growth:0},
  savings: {monthly:100000,initial:0,years:10,rate:14,bankId:'manual'},
  budget: {deposit:6000000,monthly:250000,years:20,rate:15}
};
const bounds = {
  mortgage: {price:[1,100000000000],down:[0,100],rate:[0,100],years:[1,50,true]},
  rent: {monthly:[1,10000000],years:[1,50,true],growth:[0,30]},
  savings: {monthly:[0,1000000000],initial:[0,100000000000],years:[1,50,true],rate:[0,100]},
  budget: {deposit:[0,100000000000],monthly:[0,1000000000],years:[1,50,true],rate:[0,100]}
};
bounds.rentMortgage = bounds.mortgage;
const state = structuredClone(defaults);
const rentMortgageDefault = () => ({...structuredClone(defaults.mortgage),price:30000000});
state.rentMortgage = rentMortgageDefault();
// The page asks for a home price and a programme; `state.budget` is derived from it for the
// city comparison and for saved plans.
function syncLoan() {
  const m=state.mortgage;
  Object.assign(state.budget,{deposit:m.price*m.down/100,monthly:mortgage(m).payment,rate:m.rate,years:m.years});
}
function usePrice(price) { state.mortgage.price=price;go('budget'); }
function adoptMortgage(values) { state.mortgage={...defaults.mortgage,...values}; }
// Plans saved earlier hold a deposit and a payment: turn them back into a price.
function adoptBudget(values) {
  const {price,down}=linkLoan(values,'monthly');
  state.mortgage={...defaults.mortgage,price:Math.round(price),down:Number(down.toFixed(2)),rate:values.rate,years:values.years};
}
const mortgageGroup = () => activePage === 'rent' ? 'rentMortgage' : 'mortgage';
const scenarioKey = 'baspanaPlansV1';
const $ = selector => document.querySelector(selector);
const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[char]));
let lang = 'kk';
try { const saved = localStorage.getItem('baspanaLanguage'); if (['kk','ru','en'].includes(saved)) lang = saved; } catch {}
let activePage = pageFromPath();
let plans = readPlans();
let data = null;
let loading = true;
let loadFailed = false;
let housingKind = location.pathname==='/developers'?'new':new URLSearchParams(location.search).get('type')==='resale'?'resale':'new';
let dashCity='Алматы',dashArea=60;
let priceMarket = 'new';
let priceSearch = '';
let priceSort = 'default';
let priceArea = 60;
let gbgFilters = {view:'projects',city:'',status:'',program:'',open:''};
let listingFilters = {city:'',rooms:'',maxPrice:'',sort:'priceAsc'};
const projectCities={almaty:'Алматы',astana:'Астана',kyzylorda:'Қызылорда'};
if(activePage==='catalog'){activePage='listings';history.replaceState({},'', '/listings?type=new');}
let deltaParams = {...DELTA_DEFAULTS};
let budgetCity = 'Алматы';
let budgetMarket = 'new';
let chartModel = null;
let toastTimer;
let drawTimer;
let sharedStatus = null;
let matcherRules=null,matcherLoadFailed=false,matcherEvaluated=false;
let disposeAstanaMap=null;
async function loadMatcherRules(){
 matcherLoadFailed=false;
 try{const response=await fetch('/mortgage-rules.json');if(!response.ok)throw Error('rules');const rules=await response.json();if(rules.schemaVersion!==1||!Array.isArray(rules.programs)||!rules.programs.length)throw Error('rules');matcherRules=rules;}catch{matcherLoadFailed=true;}
 if(activePage==='matcher')render();
}
function updateMatcher(){
 chartModel=null;
 const target=$('#matcherResults');if(target)target.innerHTML=renderMatcherResults({profile:state.matcher,lang,rules:matcherRules,evaluated:matcherEvaluated,loadFailed:matcherLoadFailed});
 displayMatcherErrors(state.matcher,lang,matcherEvaluated);
}
function setMatcherField(el){
 const key=el.dataset.matcherField;if(!Object.hasOwn(MATCHER_DEFAULTS,key))return;
 state.matcher[key]=el.type==='checkbox'?el.checked:el.type==='number'||el.dataset.money!==undefined?(el.value===''?null:Number(raw(el))):el.value;
 if(key==='hasDeposit'&&!el.checked){for(const field of ['depositMonths','depositBalance','assessment']){state.matcher[field]=null;const input=$('#match-'+field);if(input)input.value='';}}
 updateMatcher();
}
function matcherPage(){return heading('matcherTitle','matcherIntro')+renderMatcher({profile:state.matcher,lang,rules:matcherRules,evaluated:matcherEvaluated,loadFailed:matcherLoadFailed});}

function t(key) { return messages[key]?.[['kk','ru','en'].indexOf(lang)] || key; }
function translate(value) {
  if (lang === 'kk') return value;
  if (legacy[value]) return legacy[value][lang === 'ru' ? 0 : 1];
  const quarter = value.match(/^(\d{4}) ж\. (I{1,3}|IV) тоқсан$/);
  if (quarter) return lang === 'ru' ? quarter[2]+' квартал '+quarter[1] : quarter[2]+' quarter '+quarter[1];
  if (value.endsWith(' млн ₸ бастап')) return lang === 'ru' ? 'От '+value.replace(' бастап','') : 'From '+value.replace(' млн ₸ бастап',' million ₸');
  const room = value.match(/^(\d) бөлме, ([\d,]+) м² бастап$/);
  if (room) return lang === 'ru' ? room[1]+' комн., от '+room[2]+' м²' : room[1]+' rooms, from '+room[2]+' m²';
  return value;
}
function locale() { return lang === 'kk' ? 'kk-KZ' : lang === 'ru' ? 'ru-RU' : 'en-GB'; }
function number(value, digits=0) { return new Intl.NumberFormat(locale(),{maximumFractionDigits:digits}).format(value); }
function money(value) { return number(Math.round(value)) + ' ₸'; }
function compact(value) {
  const divisor = value >= 1e9 ? 1e9 : value >= 1e6 ? 1e6 : value >= 1e3 ? 1e3 : 1;
  const suffix = divisor === 1e9 ? (lang==='en'?'b':' млрд') : divisor === 1e6 ? (lang==='en'?'m':' млн') : divisor === 1e3 ? (lang==='en'?'k':' мың') : '';
  return number(value/divisor,1)+suffix;
}
function dateLabel(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? '' : new Intl.DateTimeFormat(locale(),{day:'numeric',month:'short',year:'numeric'}).format(date);
}
function calendarDate(value) {
  const date=new Date(value+'T00:00:00Z');
  if(lang==='kk')return date.getUTCDate()+' '+['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'][date.getUTCMonth()]+' '+date.getUTCFullYear();
  return new Intl.DateTimeFormat(locale(),{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);
}
function periodLabel() {
  if (!data) return '';
  const [year, month] = data.pricesPeriod.split('-').map(Number);
  if (lang === 'kk') return year + ' жылғы ' + ['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'][month-1];
  return new Intl.DateTimeFormat(locale(),{month:'long',year:'numeric',timeZone:'UTC'}).format(new Date(Date.UTC(year,month-1,1)));
}
function icon(name) { return `<i class="bx bx-${name}" aria-hidden="true"></i>`; }
function pageFromPath() { return location.pathname==='/calculator'?'budget':Object.keys(routes).find(key => routes[key] === location.pathname) || (location.pathname==='/plan'?'matcher':'dashboard'); }
function validInputs(group, values) {
  if(group==='matcher')return validateMatcherProfile(values).length===0;
  if(group==='rentMortgage')group='mortgage';
  if(group==='mortgage'&&values?.bankId!=null&&values.bankId!=='manual'&&!bankById(values.bankId))return false;
  if(group==='mortgage'&&values?.builtYear!=null&&(!Number.isInteger(values.builtYear)||values.builtYear<1800||values.builtYear>new Date().getFullYear()))return false;
  return values && Object.entries(bounds[group]).every(([key,[min,max,integer]]) => {
    const value = values[key];
    return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max && (!integer || Number.isInteger(value));
  });
}
function validPlan(plan) {
  return plan && Object.keys(defaults).includes(plan.page) && typeof plan.name === 'string' && plan.name.length > 0 && plan.name.length <= 80 &&
    typeof plan.id === 'string' && plan.id.length <= 100 && typeof plan.date === 'string' && !Number.isNaN(Date.parse(plan.date)) && validInputs(plan.page,plan.values) &&
    (plan.page !== 'rent' || validInputs('mortgage',plan.mortgage));
}
function readPlans() {
  try { const saved = JSON.parse(localStorage.getItem(scenarioKey) || '[]'); return Array.isArray(saved) ? saved.filter(validPlan).slice(0,30) : []; } catch { return []; }
}
function storePlans(next) {
  try { localStorage.setItem(scenarioKey,JSON.stringify(next)); plans=next; updateCount(); return true; } catch { toast(t('storageError')); return false; }
}
function updateCount() { $('#scenarioCount').textContent = plans.length; }
function toast(message) {
  clearTimeout(toastTimer); $('#toast').textContent=message; $('#toast').hidden=false;
  toastTimer=setTimeout(()=>$('#toast').hidden=true,4000);
}
function syncSidebar() {
  $('#sidebar').inert = true;
  $('#sidebar').setAttribute('aria-hidden','true');
}
let megaTimer;
function setMenu(open) {
  const mega=$('#megaMenu'),button=$('#menuButton');
  if(!mega||(!open&&mega.hidden))return;
  clearTimeout(megaTimer);
  button.setAttribute('aria-expanded',String(open));
  document.body.classList.toggle('mega-open',open);
  if(open){mega.hidden=false;void mega.offsetWidth;mega.classList.add('open');}
  else{mega.classList.remove('open');megaTimer=setTimeout(()=>{mega.hidden=true;},320);}
}
function enterPage() {
  const content=$('#content');content.classList.remove('page-enter');void content.offsetWidth;content.classList.add('page-enter');
  clearTimeout(enterPage.timer);enterPage.timer=setTimeout(()=>content.classList.remove('page-enter'),1100);
}
function megaTile(page,index) {
  const active=page===activePage;
  const badge=page==='scenarios'&&plans.length?`<b class="mega-badge">${plans.length}</b>`:'';
  return `<a class="mega-tile${active?' active':''}" style="--i:${index}" href="${routes[page]}" data-nav="${page}"${active?' aria-current="page"':''}><span class="mega-ico">${icon(icons[page])}</span><span class="mega-txt"><strong>${t(page)}</strong><small>${t('menuDesc_'+page)}</small></span>${badge}<i class="bx bx-right-arrow-alt mega-go" aria-hidden="true"></i></a>`;
}
function megaMenu() {
  let index=0;
  const group=(label,pages)=>`<div class="mega-group">${label?`<h3>${t(label)}</h3>`:''}${pages.map(page=>megaTile(page,index++)).join('')}</div>`;
  return `<div class="mega-cols"><div class="mega-col">${group('navPlanning',['matcher','budget','savings','rent'])}</div><div class="mega-col">${group('navMarket',['astana','prices','listings'])}${group('navCompanies',['gbg'])}</div><div class="mega-col">${group('',['dashboard'])}${group('navPersonal',['account','scenarios'])}<div class="mega-note" style="--i:${index++}">${icon('shield-quarter')}<span>${t('privacy')}</span></div><a class="mega-admin" style="--i:${index++}" href="/admin">${icon('cog')}<span>${t('admin')}</span></a></div></div>`;
}
function go(page, push=true) {
  if (!routes[page]) return;
  if(page==='catalog'){page='listings';housingKind='new';}
  if(page==='mortgage')page='budget';
  activePage=page;
  if (push) history.pushState({},'',page==='listings'?'/listings?type='+housingKind:routes[page]);
  setMenu(false);
  render(); window.scrollTo({top:0}); enterPage();
}
function navLink(page) { return `<a href="${routes[page]}" data-nav="${page}" data-route="${page}" class="nav-item ${page===activePage?'active':''}" ${page===activePage?'aria-current="page"':''}>${icon(icons[page])}<span>${t(page)}</span></a>`; }
function actions() {
  if (!defaults[activePage]) return '';
  if(activePage==='matcher')return `<div class="page-actions"><button class="button primary" data-action="save">${icon('bookmark-plus')}${mt('save',lang)}</button></div>`;
  return `<div class="page-actions"><button class="button" data-action="share">${icon('link')}<span>${t('share')}</span></button><button class="button" data-action="print">${icon('printer')}<span>${t('print')}</span></button><button class="button primary" data-action="save">${icon('bookmark-plus')}<span>${t('save')}</span></button></div>`;
}
function heading(titleKey,introKey) {
  return `<div class="print-heading">БаспанаLab · ${t('reportDate')} ${dateLabel(new Date().toISOString())}</div><div class="page-heading"><div><h1>${t(titleKey)}</h1><p>${t(introKey)}</p></div>${actions()}</div>`;
}
function field(group,key,label,unit='₸',full=false) {
  const [min,max,integer] = bounds[group][key];
  return `<div class="field ${full?'full':''}"><label for="${group}-${key}">${t(label)}</label><div class="input-wrap"><input id="${group}-${key}" name="${key}" ${unit==='₸'?'type="text" data-money inputmode="numeric"':'type="number" inputmode="decimal"'} min="${min}" max="${max}" step="${integer?'1':'any'}" value="${state[group][key]}" data-group="${group}" data-key="${key}" required><span class="unit">${unit}</span></div></div>`;
}
function panelHeading(label,iconName) { return `<div class="panel-heading"><h2>${t(label)}</h2><span class="icon-box">${icon(iconName)}</span></div>`; }
function summary(label,id,foot,featured=false,iconName='wallet') { return `<article class="stat-card ${featured?'featured':''}"><div class="stat-label">${icon(iconName)}<span>${t(label)}</span></div><div class="stat-value" data-out="${id}">—</div>${foot?`<div class="stat-foot">${t(foot)}</div>`:''}</article>`; }
function detail(label,id) { return `<div class="detail-row"><span>${t(label)}</span><strong data-out="${id}">—</strong></div>`; }
function assumptions(key) { return `<details class="details"><summary>${t('assumptions')}</summary><p>${t(key)}</p></details>`; }
function formFooter() { return `<div class="form-footer"><span class="mini-label">${icon('check-shield')}БаспанаLab</span><button class="button ghost small" type="button" data-action="reset">${t('reset')}</button></div>`; }
function chartPanel(title,series) { return `<section class="panel"><div class="chart-header"><h2>${t(title)}</h2><span class="icon-box">${icon('line-chart')}</span></div><div class="chart-legend">${series.map(([key,color])=>`<span class="legend-key" style="--key-color:${color}">${t(key)}</span>`).join('')}</div><div class="chart-container"><canvas id="planChart" role="img" aria-label="${t(title)}"></canvas></div><div class="chart-footer"><span>₸</span><span>${t('year')}</span></div><details class="details"><summary>${t('schedule')}</summary><div class="table-wrap" id="annualTable"></div></details></section>`; }
function shortcuts() { return `<div class="shortcut-grid"><a class="shortcut" href="/budget" data-nav="budget"><span class="icon-box">${icon('slider-alt')}</span><div><h3>${t('tryBudget')}</h3><p>${t('tryBudgetText')}</p></div></a><a class="shortcut" href="/prices" data-nav="prices"><span class="icon-box">${icon('bar-chart-alt-2')}</span><div><h3>${t('explorePrices')}</h3><p>${t('explorePricesText')}</p></div></a></div>`; }
const bankInfoBox='<div id="bankInfo" class="bank-info" aria-live="polite"></div>';
function bankPanel() {
 return `<div class="field full"><label for="mortgageBank">${t('chooseBank')}</label><select id="mortgageBank"><option value="manual">${t('manualBank')}</option>${banks.map(b=>`<option value="${b.id}" ${state[mortgageGroup()].bankId===b.id?'selected':''}>${escapeHTML(b.name)}</option>`).join('')}</select><p class="form-note">${t('bankAuto')}</p>${activePage==='budget'?'':bankInfoBox}</div>`;
}
function updateBankInfo(){
 const el=$('#bankInfo');if(!el)return;const b=bankById(state[mortgageGroup()].bankId);if(!b){el.innerHTML='';return;}
 const v=state[mortgageGroup()],custom=v.rate!==b.rate||v.down!==b.down||v.years!==b.years;
 const outside=v.rate<b.rate||v.rate>b.maxRate||v.down<b.down||v.years>b.years||v.years<b.minYears;
 el.innerHTML=`${bankLogo(b.id)}<strong>${t('nominalRate')}: ${number(b.rate,2)}${b.maxRate!==b.rate?'–'+number(b.maxRate,2):''}%</strong><p>${t('effectiveRate')}: ${b.gesv||t('askBank')}</p><p>${t('downPercent')}: ${b.down}% · ${t('term')}: ${b.minYears?b.minYears+'–':'≤ '}${b.years} ${t('years')}</p><p>${escapeHTML(b.note[['kk','ru','en'].indexOf(lang)])}</p>${custom?`<p class="bank-edited">${t(outside?'bankOutside':'bankEdited')}</p>`:''}<p>${t('bankCostsNote')}</p><p>${t('bankChecked')} <a href="${b.url}" target="_blank" rel="noopener noreferrer">${t('source')}</a></p>`;
}
function buildingYearPanel() {
 const year=state[mortgageGroup()].builtYear??'';
 return `<section class="building-check"><h2>${t('buildingTitle')}</h2><div class="field" style="margin-top:16px"><label for="builtYear">${t('builtYear')}</label><input class="search-input" id="builtYear" type="number" inputmode="numeric" min="1800" max="${new Date().getFullYear()}" step="1" placeholder="2005" value="${year}" aria-describedby="buildingYearResult"></div><div id="buildingYearResult" aria-live="polite"></div><p class="form-note">${t('buildingNote')}</p><p class="form-note">${t('yearChecked')}</p></section>`;
}
function updateBuildingYear() {
 const box=$('#buildingYearResult');if(!box)return;
 const year=state[mortgageGroup()].builtYear,current=new Date().getFullYear();
 if(year!==null&&year!==undefined&&(!Number.isInteger(year)||year<1800||year>current)){box.textContent=t('yearInvalid').replace('{year}',current);return;}
 box.innerHTML=[['BCC · #Ипотека онлайн',1960,'https://www.bcc.kz/bcc-journal/mortgage-calculator/'],['Freedom Bank · '+t('resaleMarket'),1965,'https://support.bankffin.kz/ru/fiz-litsam/cifrovaya-ipoteka-vtorichnoe-zhile-new/kak-otsrochit-platezh']].map(([name,min,url])=>`<div class="year-bank"><strong>${escapeHTML(name)}</strong><span>${t('yearFrom')} ${min}</span><p>${year==null?t('yearEnter'):year<min?t('yearTooOld'):t('yearMatches')}</p><a href="${url}" target="_blank" rel="noopener noreferrer">${t('source')}</a></div>`).join('');
}
function mortgageFields(group) {
 return `${bankPanel()}${field(group,'price','price','₸',true)}${field(group,'down','downPercent','%')}${field(group,'rate','annualRate','%')}${field(group,'years','term',t('years'),true)}`;
}
function rentPage() { return heading('rentTitle','rentIntro') + `
  <div class="summary-grid">${summary('rentPaid','rentTotal','',true,'key')}${summary('mortgagePaid','mortgageTotal','includesDown',false,'home-alt-2')}${summary('cashDifference','difference','',false,'transfer-alt')}</div>
  <div class="comparison-inputs"><section class="panel">${panelHeading('rentInputs','transfer-alt')}<form id="activeForm" novalidate><div class="fields">${field('rent','monthly','monthlyRent','₸',true)}${field('rent','years','comparisonTerm',t('years'))}${field('rent','growth','rentGrowth','%')}</div><p class="error-message" id="formError" role="status"></p>${formFooter()}</form>${assumptions('rentNote')}</section>
  <section class="panel">${panelHeading('mortgage','home-alt-2')}<div class="fields">${mortgageFields('rentMortgage')}</div>${detail('monthlyPayment','linkedPayment')}${detail('loanAmount','rentPrincipal')}${detail('interest','rentInterest')}${detail('totalCost','rentLoanTotal')}${assumptions('modelNote')}${buildingYearPanel()}</section></div>
  ${chartPanel('cashChart',[['rentPaid','#b8892d'],['mortgagePaid','#087c64']])}<section class="panel small-panel">${detail('downAmount','deposit')}${detail('loanCost','payments')}</section><div class="outlay-result" aria-live="polite"><span id="rentVerdict"></span><strong data-out="difference">—</strong></div>${renderDeltaW({lang,params:deltaParams})}`; }
function depositPanel() {
  return `<div class="field full"><label for="depositBank">${inLang('Банк және депозит','Банк и депозит','Bank and deposit')}</label><select id="depositBank"><option value="manual">${inLang('Өз мөлшерлемем','Своя ставка','My own rate')}</option>${deposits.map(d=>`<option value="${d.id}"${state.savings.bankId===d.id?' selected':''}>${escapeHTML(d.name)}${d.premium?'':' · '+number(d.rate,2)+'%'}</option>`).join('')}</select></div>`;
}
function updateDepositInfo(result) {
  const box=$('#depositInfo'),d=depositById(state.savings.bankId);if(!box)return;if(!d){box.innerHTML='';return;}
  const n=['kk','ru','en'].indexOf(lang);
  box.innerHTML=`${logo(d.bank)}<strong>${t('nominalRate')}: ${number(d.rate,2)}%</strong>${d.effective?`<p>${t('effectiveRate')}: ${number(d.effective,2)}%</p>`:''}${d.premium?`<p><b>${inLang('Мемлекет сыйлығы','Премия государства','State premium')}: ${money(result.premium)}</b></p>`:''}<p>${escapeHTML(d.note[n])}</p>${state.savings.rate!==d.rate?`<p class="bank-edited">${inLang('Мөлшерлеме өзгертілді, бұл банктің жарияланған мөлшерлемесі емес.','Ставка изменена, это не опубликованная ставка банка.','The rate was edited and is not the bank’s published one.')}</p>`:''}${d.premium?'':`<p>${inLang('Бұл 12 айлық мөлшерлеме. Депозит ұзартылғанда банк оны өзгертуі мүмкін.','Ставка для срока 12 месяцев. При продлении банк может её изменить.','This is a 12-month rate. The bank may change it on renewal.')}</p>`}<p>${inLang('Тексерілді','Проверено','Checked')}: ${DEPOSITS_CHECKED}. <a href="${d.url}" target="_blank" rel="noopener noreferrer">${t('source')}</a>${d.via?` · <a href="${d.via}" target="_blank" rel="noopener noreferrer">BankInfo</a>`:''}</p>`;
}
function savingsPage() { return heading('savingsTitle','savingsIntro') + `
  <div class="summary-grid">${summary('finalSavings','balance','',true,'wallet-alt')}${summary('contributions','contributed','',false,'coin-stack')}${summary('savingsInterest','earned','',false,'trending-up')}</div>
  <div class="work-grid"><section class="panel">${panelHeading('savingsInputs','wallet-alt')}<form id="activeForm" novalidate><div class="fields">${field('savings','initial','initial','₸',true)}${field('savings','monthly','monthlyContribution','₸',true)}${depositPanel()}${field('savings','rate','annualRate','%')}${field('savings','years','savingTerm',t('years'))}</div><div id="depositInfo" class="bank-info" aria-live="polite"></div><p class="error-message" id="formError" role="status"></p>${formFooter()}</form>${assumptions('savingsNote')}</section><div>${chartPanel('growthChart',[['finalSavings','#087c64'],['contributions','#b8892d']])}${shortcuts()}</div></div>`; }
function cityOptions(selected) { return data?.prices.map(row=>`<option value="${escapeHTML(row.city)}" ${row.city===selected?'selected':''}>${escapeHTML(translate(row.city))}</option>`).join('') || `<option>${t('loading')}</option>`; }
const inLang=(...copy)=>copy[['kk','ru','en'].indexOf(lang)];
function budgetPage() { return heading('budgetTitle','budgetIntro') + `
  <div class="work-grid loan-page"><section class="panel">${panelHeading('budgetInputs','slider-alt')}<form id="activeForm" novalidate><div class="fields">${field('mortgage','price','price','₸',true)}${bankPanel()}${field('mortgage','rate','annualRate','%')}${field('mortgage','years','term',t('years'))}${field('mortgage','down','downPercent','%',true)}<p class="down-sum" aria-live="polite"><span>${inLang('Барлық мерзімде төлейсіз','Заплатите за всё время','You pay over the whole term')}</span><strong data-out="total">—</strong></p></div>${bankInfoBox}<p class="error-message" id="formError" role="status"></p>${formFooter()}</form><details class="details"><summary>${t('assumptions')}</summary><p>${t('modelNote')}</p></details><details class="details"><summary>${t('buildingTitle')}</summary>${buildingYearPanel()}</details></section>
  <div><section class="loan-result" aria-live="polite"><div class="is-main"><span>${t('monthlyPayment')}</span><strong data-out="payment">—</strong></div><div><span>${inLang('Барлығы төлейсіз','Всего вы заплатите','You will pay in total')}</span><strong data-out="total">—</strong><small>${t('includesDown')}</small></div><dl>${[['price','budgetPrice'],['downAmount','deposit'],['loanAmount','principal'],['interest','interest']].map(([label,id])=>`<div><dt>${t(label)}</dt><dd data-out="${id}">—</dd></div>`).join('')}</dl></section>${chartPanel('repaymentChart',[['balance','#087c64'],['interestAccum','#b8892d']])}</div></div>
  <div id="budgetExtras">${budgetExtras()}</div>${data?'':dataStatus()}`; }
let home3d=null;
function budgetHome(){const list=cityAreas({budget:state.budget,prices:data?.prices,market:budgetMarket}),row=list.find(r=>r.city===budgetCity)||list[0];return row&&{...row,fit:list[0].area};}
function mountBudgetHome(){
  const stage=$('#home3d'),home=stage&&budgetHome(),n=['kk','ru','en'].indexOf(lang);
  home3d=home?mountHome3d(stage,{...home,meter:v=>new Intl.NumberFormat(['kk-KZ','ru-RU','en-GB'][n],{maximumFractionDigits:1}).format(v)+(n===2?' m':' м')}):null;
}
// Changing the city only moves the highlight and the 3D flat; the page is not rebuilt.
function selectBudgetCity(city){
  budgetCity=city;const home=budgetHome();if(!home||!home3d){update();return;}
  document.querySelectorAll('[data-budget-city]').forEach(b=>{const on=b.dataset.budgetCity===city;b.setAttribute('aria-pressed',on);b.parentElement.classList.toggle('is-city',on);});
  $('#home3dCaption').innerHTML=homeCaption({area:home.area,city,lang,translate});home3d.show(home);
}
function budgetExtras(){return renderBudgetExtras({period:data?periodLabel():'',budget:state.budget,prices:data?.prices,lang,market:budgetMarket,city:budgetCity,translate});}
function dataStatus() { return loadFailed ? `<div class="notice error">${t('loadError')} <button class="button small" data-action="retry">${t('retry')}</button></div>` : loading ? `<p class="muted" style="margin-top:15px">${t('loading')}</p>` : `<div class="data-meta" style="margin-top:20px">${icon('calendar')}<span>${escapeHTML(periodLabel())}</span></div>`; }
function pricesSourceInfo() {
  if(!data)return '';
  const verified=data.pricesVerification,url=verified&&safeURL(verified.source);
  return url?`<div class="prices-source"><strong>${t('pricesVerified')}</strong><p>${t('source')}: <a href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${t('statisticsBureau')} · XLSX</a></p><p>${t('publishedOn')}: ${calendarDate(verified.published)} · ${t('checkedOn')}: ${calendarDate(verified.checked)}</p><p>${t('pricesMethodNote')} <a href="https://stat.gov.kz/ru/news/tseny-i-kuplya-prodazha-na-rynke-zhilya-/" target="_blank" rel="noopener noreferrer">${t('methodology')}</a></p></div>`:`<div class="prices-source"><p>${t('pricesUnverified')}</p><a href="https://stat.gov.kz/industries/economy/prices/spreadsheets/?name=19171" target="_blank" rel="noopener noreferrer">${t('statisticsBureau')}</a></div>`;
}
function pricesPage() { return heading('pricesTitle','pricesIntro') + `<section class="panel"><div class="controls"><div class="field wide"><label for="citySearch">${t('searchCity')}</label><input class="search-input" id="citySearch" type="search" value="${escapeHTML(priceSearch)}" autocomplete="off"></div><div class="field"><label for="priceArea">${t('area')} · m²</label><div class="input-wrap"><input id="priceArea" type="number" min="1" max="10000" step="1" value="${priceArea}" required><span class="unit">m²</span></div></div><div class="field"><label for="priceSort">${t('sort')}</label><select id="priceSort"><option value="default">${t('defaultSort')}</option><option value="asc" ${priceSort==='asc'?'selected':''}>${t('lowFirst')}</option><option value="desc" ${priceSort==='desc'?'selected':''}>${t('highFirst')}</option></select></div></div><div class="market-tabs"><button data-market="new" class="${priceMarket==='new'?'active':''}">${t('newMarket')}</button><button data-market="resale" class="${priceMarket==='resale'?'active':''}">${t('resaleMarket')}</button></div>${dataStatus()}<div class="table-wrap" style="margin-top:20px"><table class="data-table"><thead><tr><th>${t('city')}</th><th>${t('priceM2')}</th><th>${t('apartmentPrice')}</th><th></th></tr></thead><tbody id="priceRows"></tbody></table></div><div class="notice" style="margin-top:20px">${t('pricesNote')} ${pricesSourceInfo()}</div></section>`; }
function housingControls(){
 const cities=[...new Set([...(data?.projects||[]).map(p=>projectCities[p.city]||p.city),...(data?.listings||[]).map(p=>p.city)])].sort((a,b)=>a.localeCompare(b,locale()));
 return `<section class="panel housing-controls"><div class="field"><label for="housingKind">${t('housingType')}</label><select id="housingKind"><option value="new" ${housingKind==='new'?'selected':''}>${t('housingNew')}</option><option value="resale" ${housingKind==='resale'?'selected':''}>${t('housingResale')}</option></select></div><div class="field"><label for="housingCity">${t('city')}</label><select id="housingCity"><option value="">${t('listingAllCities')}</option>${cities.map(city=>`<option value="${escapeHTML(city)}" ${city===listingFilters.city?'selected':''}>${escapeHTML(translate(city))}</option>`).join('')}</select></div></section>`;
}
function housingPage(){
 return heading('housingTitle','housingIntro')+housingControls()+(housingKind==='new'?`${dataStatus()}<div id="projectGrid" class="catalog-grid"></div><div class="notice" style="margin-top:25px">${t('catalogNote')}</div>`:listingsPage());
}
function listingsPage() {
  return `<section class="listing-banner"><div><span class="listing-kicker">${t('listingSnapshot')}</span><h2>${t('listingFindHome')}</h2><p>${t('listingSnapshotNote')}</p></div><div class="listing-total"><strong>${data?.listings?.length||0}</strong><span>${t('listingRecords')}</span></div></section><section class="panel listing-controls"><div class="controls"><div class="field"><label for="listingRooms">${t('listingRooms')}</label><select id="listingRooms"><option value="">${t('listingAny')}</option>${[1,2,3,4,5].map(n=>`<option value="${n}" ${listingFilters.rooms===String(n)?'selected':''}>${n===5?'5+':n}</option>`).join('')}</select></div><div class="field"><label for="listingMax">${t('listingMaxPrice')}</label><div class="input-wrap"><input id="listingMax" type="text" data-money min="1" max="100000000000" step="100000" value="${escapeHTML(listingFilters.maxPrice)}" placeholder="${t('listingAny')}" inputmode="numeric"><span class="unit">₸</span></div></div><div class="field"><label for="listingSort">${t('sort')}</label><select id="listingSort"><option value="priceAsc" ${listingFilters.sort==='priceAsc'?'selected':''}>${t('lowFirst')}</option><option value="priceDesc" ${listingFilters.sort==='priceDesc'?'selected':''}>${t('highFirst')}</option><option value="areaDesc" ${listingFilters.sort==='areaDesc'?'selected':''}>${t('listingLargest')}</option><option value="recent" ${listingFilters.sort==='recent'?'selected':''}>${t('listingRecent')}</option></select></div></div><div class="listing-results"><span id="listingResultCount" role="status"></span><button class="button ghost small" data-action="resetListings">${t('reset')}</button></div><p id="listingFilterError" class="error-message" role="status"></p></section>${loadFailed?`<div class="notice error">${t('loadError')} <button class="button small" data-action="retry">${t('retry')}</button></div>`:loading?`<p class="muted">${t('loading')}</p>`:''}<div id="listingGrid" class="listing-grid"></div>`;
}
function scenariosPage() { return heading('scenariosTitle','scenariosIntro') + `<div class="notice saved-notice">${t('localOnly')}</div><div class="page-actions" style="margin-bottom:25px"><button class="button" data-action="export" ${plans.length?'':'disabled'}>${icon('download')}${t('export')}</button><button class="button" data-action="import">${icon('import')}${t('import')}</button><input type="file" id="importFile" accept="application/json,.json" hidden></div>${plans.length?`<div class="scenario-grid">${plans.map(plan=>`<article class="scenario-card"><div class="type">${icon(icons[plan.page])} ${t(plan.page)}</div><h3>${escapeHTML(plan.name)}</h3><time>${dateLabel(plan.date)}</time><div class="actions"><button class="button primary small" data-open="${escapeHTML(plan.id)}">${t('open')}</button><button class="button ghost small" data-remove="${escapeHTML(plan.id)}">${t('remove')}</button></div></article>`).join('')}</div>`:`<div class="empty-state">${icon('bookmark')}<h2>${t('emptyTitle')}</h2><p>${t('emptyText')}</p><a href="/budget" data-nav="budget" class="button primary">${t('budget')}</a></div>`}`; }
const renderers = {account:()=>renderAccount(lang),privacyPolicy:()=>renderLegal('privacy',lang),terms:()=>renderLegal('terms',lang),astana:()=>renderAstanaMap(lang),matcher:matcherPage,dashboard:()=>renderDashboard({lang,data,loading,failed:loadFailed,plans,loan:validInputs('mortgage',state.mortgage)?mortgage(state.mortgage):null,savings:validInputs('savings',state.savings)?savings(state.savings):null,savingsInputs:state.savings,city:dashCity,area:dashArea,period:data?periodLabel():'',translate}),gbg:()=>renderGBG(lang,gbgFilters),rent:rentPage,savings:savingsPage,budget:budgetPage,listings:housingPage,prices:pricesPage,catalog:housingPage,scenarios:scenariosPage};
function accountLabel(){const el=$('#accountName');if(el)el.textContent=account.user?account.user.firstName||account.user.username:['Кіру','Войти','Sign in'][['kk','ru','en'].indexOf(lang)];}
function render() {
  accountLabel();if(activePage==='matcher')applyProfile(state.matcher);
  if(disposeAstanaMap){disposeAstanaMap();disposeAstanaMap=null;}
  document.documentElement.lang=lang;
  document.title=`БаспанаLab · ${t(activePage)}`;
  document.querySelectorAll('[data-i18n]').forEach(el=>el.textContent=t(el.dataset.i18n));
  document.querySelectorAll('[data-lang]').forEach(button=>{button.classList.toggle('active',button.dataset.lang===lang);button.setAttribute('aria-pressed',button.dataset.lang===lang?'true':'false');});
  $('#navigation').innerHTML=navLink('dashboard')+[['navPlanning',['matcher','budget','savings','rent']],['navMarket',['astana','prices','listings']],['navCompanies',['gbg']],['navPersonal',['account','scenarios']]].map(([label,pages])=>`<span class="nav-section">${t(label)}</span>${pages.map(navLink).join('')}`).join('');
  $('#pageCrumb').textContent=t(activePage);
  $('#menuLabel').textContent=t('menu');
  $('#megaPanel').innerHTML=megaMenu();
  $('#content').innerHTML=renderers[activePage]();
  updateCount();
  syncSidebar();
  update();
  if(activePage==='astana')disposeAstanaMap=mountAstanaMap($('#astanaExplorer'),lang);
}
function output(key,value) { document.querySelectorAll(`[data-out="${key}"]`).forEach(el=>el.textContent=value); }
function fillSchedule(rows,columns) {
  if (!$('#annualTable')) return;
  $('#annualTable').innerHTML=`<table class="data-table"><thead><tr><th>${t('year')}</th>${columns.map(([key])=>`<th>${t(key)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr><td>${row.year}</td>${columns.map(([,key])=>`<td>${money(row[key])}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
}
function update() {
  if(activePage==='matcher'){updateMatcher();return;}
  if (activePage==='prices') { updatePrices(); return; }
  if (activePage==='listings'||activePage==='catalog') { housingKind==='new'?updateProjects():updateListings(); return; }
  if (!defaults[activePage]) return;
  if (activePage==='budget') syncLoan();
  const valid=validInputs(activePage,state[activePage]) && (activePage!=='rent'||validInputs('mortgage',state.rentMortgage)) && (activePage!=='budget'||validInputs('mortgage',state.mortgage));
  $('#formError').textContent=valid?'':t('invalidInputs');
  $('#content').classList.toggle('invalid',!valid);
  if (!valid) {
    document.querySelectorAll('[data-out]').forEach(el=>el.textContent='—');
    if ($('#rentVerdict')) $('#rentVerdict').textContent=t('invalidInputs');
    if ($('#annualTable')) $('#annualTable').replaceChildren();
    chartModel=null; scheduleDraw(); return;
  }
  if (activePage==='budget') {
    updateBuildingYear();updateBankInfo();
    const result=mortgage(state.mortgage);
    for (const [key,value] of Object.entries({budgetPrice:state.mortgage.price,payment:result.payment,interest:result.interest,total:result.total,principal:result.principal,deposit:result.deposit})) output(key,money(value));
    const rows=result.schedule.map(row=>({...row,year:row.month/12}));
    chartModel={rows,series:[{key:'balance',color:'#087c64'},{key:'interestPaid',color:'#b8892d'}]};
    fillSchedule(rows,[['balance','balance'],['interestAccum','interestPaid']]);
    const extras=$('#budgetExtras'),picking=document.activeElement?.id==='budgetMarket';if(extras){extras.innerHTML=budgetExtras();mountBudgetHome();if(picking)$('#budgetMarket')?.focus();}
  } else if (activePage==='rent') {
    updateBankInfo();updateBuildingYear();
    const loan=mortgage(state.rentMortgage),result=rentComparison(state.rentMortgage,state.rent);
    const difference=Math.round(result.mortgage)-Math.round(result.rent);
    const outputs={rentTotal:result.rent,mortgageTotal:result.mortgage,difference:Math.abs(difference),deposit:result.deposit,payments:result.payments,linkedPrice:state.rentMortgage.price,linkedPayment:loan.payment,rentPrincipal:loan.principal,rentInterest:loan.interest,rentLoanTotal:loan.total};
    for (const [key,value] of Object.entries(outputs)) output(key,money(value));
    $('#rentVerdict').textContent=t(difference>0?'rentLess':difference<0?'mortgageLess':'equal');
    chartModel={rows:result.rows,series:[{key:'rent',color:'#b8892d'},{key:'mortgage',color:'#087c64'}]};
    fillSchedule(result.rows,[['rentPaid','rent'],['mortgagePaid','mortgage']]);
  } else if (activePage==='savings') {
    const result=savings(state.savings,depositById(state.savings.bankId)?.premium?STATE_PREMIUM:null);updateDepositInfo(result);
    output('balance',money(result.balance));output('contributed',money(result.contributed));output('earned',money(result.interest));
    chartModel={rows:result.rows,series:[{key:'balance',color:'#087c64'},{key:'contributed',color:'#b8892d'}]};
    fillSchedule(result.rows,[['finalSavings','balance'],['contributions','contributed']]);
  }
  scheduleDraw();
}
function updatePrices() {
  const tbody=$('#priceRows');if (!tbody||!data) return;
  const query=priceSearch.trim().toLocaleLowerCase();
  const rows=data.prices.filter(row=>[row.city,legacy[row.city]?.[0],legacy[row.city]?.[1]].some(name=>name?.toLocaleLowerCase().includes(query)));
  const priceKey=priceMarket==='new'?'new_price':'resale_price';
  if(priceSort!=='default')rows.sort((a,b)=>(a[priceKey]-b[priceKey])*(priceSort==='asc'?1:-1));
  const validArea=Number.isInteger(priceArea)&&priceArea>=1&&priceArea<=10000;
  tbody.innerHTML=rows.length?rows.map(row=>`<tr><td>${escapeHTML(translate(row.city))}</td><td>${money(row[priceKey])}</td><td><strong>${validArea?money(row[priceKey]*priceArea):'—'}</strong></td><td><button class="button small" data-apply-city="${escapeHTML(row.city)}" ${validArea?'':'disabled'}>${t('calculateMortgage')}</button></td></tr>`).join(''):`<tr><td colspan="4">${t('noResults')}</td></tr>`;
}
function safeURL(value) { try { const u=new URL(value);return u.protocol==='https:'?u.href:null; } catch { return null; } }
function updateListings() {
  const grid=$('#listingGrid');if(!grid||!data)return;
  const max=listingFilters.maxPrice===''?Infinity:Number(listingFilters.maxPrice);
  const valid=max===Infinity||(Number.isFinite(max)&&max>=1&&max<=1e11);
  $('#listingFilterError').textContent=valid?'':t('listingInvalidMax');
  const rows=valid?(data.listings||[]).filter(row=>(!listingFilters.city||row.city===listingFilters.city)&&(!listingFilters.rooms||(listingFilters.rooms==='5'?row.rooms>=5:row.rooms===Number(listingFilters.rooms)))&&row.price<=max):[];
  rows.sort((a,b)=>listingFilters.sort==='priceDesc'?b.price-a.price:listingFilters.sort==='areaDesc'?b.area-a.area:listingFilters.sort==='recent'?b.captured_at.localeCompare(a.captured_at):a.price-b.price);
  const resale=rows.filter(row=>row.market==='resale');
  const unclassified=rows.filter(row=>!['new','resale'].includes(row.market));
  const renderListing=row=>{
    const url=safeURL(row.source),source=url?new URL(url).hostname.replace(/^www\./,''):'';
    const title=`${number(row.rooms)} ${t('listingApartment')}`;
    return `<article class="listing-card"><div class="listing-card-head"><span class="listing-home">${icon('home-alt-2')}</span><span class="listing-city">${icon('map')} ${escapeHTML(translate(row.city))}</span></div><div class="listing-card-body"><span class="housing-market-label">${row.market==='resale'?t('housingResale'):t('housingUnclassified')}</span><h3>${title}</h3><div class="listing-price">${money(row.price)}</div><p class="listing-unit">${money(row.price/row.area)} / m²</p><dl class="listing-facts"><div><dt>${t('area')}</dt><dd>${number(row.area,2)} m²</dd></div><div><dt>${t('listingFloor')}</dt><dd>${row.floor!==null&&row.floor!==undefined?number(row.floor)+(row.floors?' / '+number(row.floors):''):'—'}</dd></div></dl><div class="listing-capture">${icon('calendar')}<span>${t('listingCaptured')}: <time datetime="${escapeHTML(row.captured_at)}">${calendarDate(row.captured_at)}</time></span></div><div class="listing-card-actions"><button class="button primary" data-apply-listing="${row.id}">${t('calculateMortgage')}</button>${url?`<a class="button" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${escapeHTML(source)}</a>`:''}</div></div></article>`;
  };
  $('#listingResultCount').textContent=`${t('housingResale')}: ${number(resale.length)} · ${t('housingUnclassified')}: ${number(unclassified.length)}`;
  grid.innerHTML=(resale.length?resale.map(renderListing).join(''):`<div class="notice housing-empty">${t('housingNoVerifiedResale')}</div>`)+(unclassified.length?`<details class="housing-unclassified"><summary>${t('housingUnclassified')} · ${number(unclassified.length)}</summary><p>${t('housingUnclassifiedNote')}</p><div class="listing-grid">${unclassified.map(renderListing).join('')}</div></details>`:'');
}
function updateProjects() {
  if (!data||!$('#projectGrid')) return;
  const projects=data.projects.filter(project=>!listingFilters.city||(projectCities[project.city]||project.city)===listingFilters.city);
  $('#projectGrid').innerHTML=projects.length?projects.map(p=>{
    const url=safeURL(p.source);
    return `<article class="project-card"><div class="project-top">${/^(Компанияны|Altyn)/.test(p.developer)?`<b class="project-initial">${escapeHTML(p.name.slice(0,2))}</b>`:logo(p.developer)}<span>${escapeHTML(p.developer)}</span></div><div class="project-body"><h3>${escapeHTML(p.name)}</h3><p class="muted">${escapeHTML(p.developer)}</p><div class="project-fact">${icon('map')}<span>${escapeHTML(translate(p.address))}</span></div><div class="project-fact">${icon('calendar')}<span>${t('completion')} · ${escapeHTML(translate(p.completion))}</span></div><div class="project-price">${escapeHTML(translate(p.price))}</div><div class="project-fact">${icon('info-circle')}<span>${escapeHTML(translate(p.details))}</span></div>${url?`<a class="button" href="${escapeHTML(url)}" target="_blank" rel="noopener noreferrer">${t('projectSource')}</a>`:''}</div></article>`;
  }).join(''):`<div class="notice">${t('noResults')}</div>`;
}
function scheduleDraw() { cancelAnimationFrame(drawTimer);drawTimer=requestAnimationFrame(drawChart); }
function drawChart() {
  const canvas=$('#planChart');if(!canvas)return;
  const box=canvas.parentElement.getBoundingClientRect();if(!box.width)return;
  const ratio=Math.min(window.devicePixelRatio||1,2);
  canvas.width=Math.round(box.width*ratio);canvas.height=Math.round(box.height*ratio);
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.scale(ratio,ratio);
  const width=box.width,height=box.height,pad={left:64,right:18,top:22,bottom:31};
  const w=width-pad.left-pad.right,h=height-pad.top-pad.bottom;
  ctx.font='11px Manrope, Arial';ctx.lineWidth=1;
  const rows=chartModel?.rows||[];
  const maximum=Math.max(1,...rows.flatMap(row=>chartModel.series.map(series=>row[series.key])))*1.12;
  ctx.textAlign='right';ctx.fillStyle='#9cbab2';
  for(let step=0;step<=4;step++){
    const y=pad.top+h-step*h/4;
    ctx.strokeStyle='#edf6f4';ctx.beginPath();ctx.moveTo(pad.left,y);ctx.lineTo(width-pad.right,y);ctx.stroke();
    ctx.fillText(compact(maximum*step/4),pad.left-12,y+4);
  }
  if(!rows.length)return;
  const last=rows.at(-1).year||1;
  const x=value=>pad.left+value/last*w,y=value=>pad.top+h-value/maximum*h;
  ctx.textAlign='center';
  const ticks=Math.min(5,last);
  for(let step=0;step<=ticks;step++)ctx.fillText(number(Math.round(last*step/ticks)),x(last*step/ticks),height-8);
  chartModel.series.forEach((series,index)=>{
    if(index===0){
      const gradient=ctx.createLinearGradient(0,pad.top,0,pad.top+h);gradient.addColorStop(0,series.color+'22');gradient.addColorStop(1,series.color+'00');
      ctx.beginPath();ctx.moveTo(x(rows[0].year),pad.top+h);rows.forEach(row=>ctx.lineTo(x(row.year),y(row[series.key])));ctx.lineTo(x(rows.at(-1).year),pad.top+h);ctx.closePath();ctx.fillStyle=gradient;ctx.fill();
    }
    ctx.strokeStyle=series.color;ctx.lineWidth=2.7;ctx.lineJoin='round';ctx.lineCap='round';ctx.beginPath();rows.forEach((row,i)=>{if(i)ctx.lineTo(x(row.year),y(row[series.key]));else ctx.moveTo(x(row.year),y(row[series.key]))});ctx.stroke();
    const point=rows.at(-1);ctx.fillStyle=series.color;ctx.beginPath();ctx.arc(x(point.year),y(point[series.key]),4,0,Math.PI*2);ctx.fill();
  });
}
async function loadContent() {
  loading=true;loadFailed=false;
  try {
    const response=await fetch('/api/content');if(!response.ok)throw Error('data');
    const result=await response.json();
    if(!Array.isArray(result.prices)||!Array.isArray(result.projects)||!/^\d{4}-(0[1-9]|1[0-2])$/.test(result.pricesPeriod))throw Error('data');
    data=result;loading=false;
  } catch { loading=false;loadFailed=true; }
  if(['dashboard','prices','catalog','budget','listings'].includes(activePage))render();
}
function buildPlan(name) {
  return {id:crypto.randomUUID(),name,page:activePage,date:new Date().toISOString(),values:structuredClone(state[activePage]),...(activePage==='rent'?{mortgage:structuredClone(state.rentMortgage)}:{}),...(activePage==='matcher'?{rulesVersion:matcherRules.version}:{})};
}
function currentValid() { if(activePage==='matcher')return !!(matcherRules&&matcherEvaluated&&validInputs('matcher',state.matcher));return defaults[activePage]&&validInputs(activePage,state[activePage])&&(activePage!=='rent'||validInputs('mortgage',state.rentMortgage))&&(activePage!=='budget'||validInputs('mortgage',state.mortgage)); }
async function sharePlan() {
  if(activePage==='matcher')return;
  if(!currentValid()){toast(t('invalidInputs'));return;}
  const plan=buildPlan(t(activePage));
  const url=new URL(routes[activePage],location.origin);
  url.hash=new URLSearchParams({plan:JSON.stringify({page:plan.page,values:plan.values,mortgage:plan.mortgage}),lang}).toString();
  try{await navigator.clipboard.writeText(url.href);toast(t('copied'));}catch{window.prompt(t('copyFailed'),url.href);}
}
function restoreSharedPlan() {
  if(!location.hash)return;
  try{
    const params=new URLSearchParams(location.hash.slice(1)),raw=params.get('plan');if(!raw)return;
    if(raw.length>4000)throw Error('size');const plan=JSON.parse(raw);
    if(plan.page==='matcher'||!Object.keys(defaults).includes(plan.page)||!validInputs(plan.page,plan.values)||(plan.page==='rent'&&!validInputs('mortgage',plan.mortgage)))throw Error('values');
    for(const key of Object.keys(defaults[plan.page]))state[plan.page][key]=plan.values[key]??defaults[plan.page][key];
    if(plan.page==='rent')state.rentMortgage={...plan.mortgage};
    if(['kk','ru','en'].includes(params.get('lang')))lang=params.get('lang');
    if(plan.page==='budget')adoptBudget(plan.values);
    if(plan.page==='mortgage')adoptMortgage({...plan.values});
    activePage=plan.page==='mortgage'?'budget':plan.page;sharedStatus='sharedLoaded';
  }catch{sharedStatus='sharedInvalid';}
}
function downloadPlans() {
  const blob=new Blob([JSON.stringify({version:1,plans},null,2)],{type:'application/json'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='BaspanaLab-plans.json';link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
async function importPlans(file) {
  if(!file)return;
  try{
    if(file.size>524288)throw Error('size');const value=JSON.parse(await file.text());
    if(value.version!==1||!Array.isArray(value.plans)||!value.plans.length||!value.plans.every(validPlan))throw Error('format');
    if(value.plans.length+plans.length>30){toast(t('limitError'));return;}
    const next=value.plans.map(p=>({...p,id:crypto.randomUUID()}));
    if(storePlans([...plans,...next])){render();toast(t('imported'));}
  }catch{toast(t('invalidFile'));}
}

$('#content').addEventListener('input',event=>{
  const el=event.target;
  if(el.dataset.delta){const k=el.dataset.delta;deltaParams[k]=el.value===''?NaN:Number(raw(el));const out=$('#deltaWResult');if(out)out.innerHTML=renderDeltaWResult({lang,params:deltaParams});return;}
  if(el.dataset.matcherField){if(el.type==='number'||el.dataset.money!==undefined)setMatcherField(el);return;}
  if(el.id==='dashArea'){dashArea=el.value===''?NaN:Number(el.value);const template=document.createElement('template');template.innerHTML=renderers.dashboard();$('.dash-market-prices').innerHTML=template.content.querySelector('.dash-market-prices').innerHTML;return;}
  if(el.id==='builtYear'){state[mortgageGroup()].builtYear=el.value===''?null:Number(el.value);updateBuildingYear();return;}
  if(el.dataset.group){state[el.dataset.group][el.dataset.key]=el.value===''?NaN:Number(raw(el));update();}
  else if(el.id==='citySearch'){priceSearch=el.value;updatePrices();}
  else if(el.id==='priceArea'){priceArea=el.value===''?NaN:Number(el.value);updatePrices();}
  else if(el.id==='listingMax'){listingFilters.maxPrice=raw(el);updateListings();}
});
$('#content').addEventListener('change',event=>{
  const el=event.target;
  if(el.dataset.matcherField){if(el.type!=='number'&&el.dataset.money===undefined)setMatcherField(el);return;}
  if(['gbgCity','gbgStatus','gbgProgram'].includes(el.id)){gbgFilters[({gbgCity:'city',gbgStatus:'status',gbgProgram:'program'})[el.id]]=el.value;render();return;}
  if(el.id==='dashCity'){dashCity=el.value;render();return;}
  if(el.id==='dashArea'){dashArea=el.value===''?NaN:Number(el.value);render();return;}
  if(el.id==='depositBank'){const d=depositById(el.value);state.savings.bankId=d?d.id:'manual';if(d)state.savings.rate=d.rate;render();$('#depositBank').focus();return;}
  if(el.id==='mortgageBank'){state[mortgageGroup()]=bankPreset(el.value,state[mortgageGroup()]);render();return;}
  if(el.id==='budgetMarket'){budgetMarket=el.value;update();}
  if(el.id==='priceSort'){priceSort=el.value;updatePrices();}
  if(el.id==='housingCity'){listingFilters.city=el.value;render();return;}
  if(el.id==='housingKind'){housingKind=el.value==='new'?'new':'resale';history.pushState({},'', '/listings?type='+housingKind);render();return;}
  if(el.id==='listingRooms'){listingFilters.rooms=el.value;updateListings();}
  if(el.id==='listingSort'){listingFilters.sort=el.value;updateListings();}
  if(el.id==='importFile')importPlans(el.files[0]);
});
$('#content').addEventListener('submit',event=>{event.preventDefault();if(event.target.id==='matcherForm'){matcherEvaluated=true;updateMatcher();const first=$('#matcherForm [aria-invalid="true"]');if(first){const details=first.closest('details');if(details)details.open=true;first.focus();}else $('#matcherResults')?.scrollIntoView({behavior:'smooth',block:'start'});return;}update();});
document.addEventListener('click',event=>{
  const target=event.target.closest('button,a');if(!target)return;
  if(target.dataset.budgetCity){selectBudgetCity(target.dataset.budgetCity);return;}
  if(target.dataset.matcherJump){event.preventDefault();$('#matcher-'+target.dataset.matcherJump)?.scrollIntoView({behavior:'smooth',block:'start'});return;}
  if(target.dataset.gbgView){gbgFilters.view=target.dataset.gbgView;render();window.scrollTo({top:0});return;}
  if(target.dataset.gbgOpen){gbgFilters.view='programs';gbgFilters.open=target.dataset.gbgOpen;render();$('#gbg-program-'+gbgFilters.open)?.scrollIntoView({block:'center',behavior:'smooth'});return;}
  if(target.dataset.nav){if(event.metaKey||event.ctrlKey||event.shiftKey||event.altKey)return;event.preventDefault();go(target.dataset.nav);return;}
  if(target.dataset.lang){lang=target.dataset.lang;try{localStorage.setItem('baspanaLanguage',lang)}catch{}render();return;}
  if(target.dataset.market){priceMarket=target.dataset.market;render();return;}

  if(target.dataset.applyCity){const row=data?.prices.find(row=>row.city===target.dataset.applyCity);if(row&&Number.isInteger(priceArea)&&priceArea>=1&&priceArea<=10000)usePrice(priceArea*(priceMarket==='new'?row.new_price:row.resale_price));return;}
  if(target.dataset.applyListing){const row=data?.listings?.find(row=>String(row.id)===target.dataset.applyListing);if(row&&Number.isFinite(row.price)&&row.price>=1&&row.price<=1e11)usePrice(row.price);return;}
  if(target.dataset.open){const plan=plans.find(p=>p.id===target.dataset.open);if(plan){if(plan.page==='mortgage')adoptMortgage(plan.values);else state[plan.page]={...plan.values};if(plan.page==='budget')adoptBudget(plan.values);if(plan.page==='matcher')matcherEvaluated=true;if(plan.page==='rent'&&plan.mortgage)state.rentMortgage={...plan.mortgage};go(plan.page);}return;}
  if(target.dataset.remove){if(storePlans(plans.filter(p=>p.id!==target.dataset.remove)))render();return;}
  const action=target.dataset.action;
  if(action==='matcherReset'){state.matcher=structuredClone(MATCHER_DEFAULTS);matcherEvaluated=false;render();return;}
  if(action==='matcherRetry'){loadMatcherRules();return;}
  if(action==='reset'){state[activePage]=structuredClone(defaults[activePage]);if(activePage==='rent')state.rentMortgage=rentMortgageDefault();if(activePage==='budget')state.mortgage=structuredClone(defaults.mortgage);render();}
  if(action==='share')sharePlan();
  if(action==='print'){if(currentValid())window.print();else toast(t('invalidInputs'));}
  if(action==='save'){
    if(!currentValid()){toast(activePage==='matcher'?mt('noMatchesSave',lang):t('invalidInputs'));if(activePage==='matcher'){matcherEvaluated=true;updateMatcher();}return;}
    if(plans.length>=30){toast(t('limitError'));return;}
    $('#scenarioName').value=t(activePage)+' · '+dateLabel(new Date().toISOString());$('#saveDialog').showModal();$('#scenarioName').focus();
  }
  if(action==='export')downloadPlans();
  if(action==='import')$('#importFile').click();
  if(action==='retry')loadContent();
  if(action==='resetListings'){listingFilters={city:'',rooms:'',maxPrice:'',sort:'priceAsc'};render();}
});
$('#saveForm').addEventListener('submit',event=>{
  event.preventDefault();const name=$('#scenarioName').value.trim();if(!name||!currentValid())return;
  if(plans.length>=30){toast(t('limitError'));return;}
  if(storePlans([buildPlan(name),...plans])){$('#saveDialog').close();toast(t('saved'));}
});
$('#closeDialog').addEventListener('click',()=>$('#saveDialog').close());
$('#menuButton').addEventListener('click',()=>setMenu(!document.body.classList.contains('mega-open')));
$('#megaMenu').addEventListener('click',event=>{if(event.target===event.currentTarget||event.target.closest('a[href="/admin"]'))setMenu(false);});
window.addEventListener('popstate',()=>{activePage=pageFromPath();if(activePage==='catalog'){activePage='listings';housingKind='new';}else if(activePage==='listings')housingKind=new URLSearchParams(location.search).get('type')==='resale'?'resale':'new';render();});
window.addEventListener('hashchange',()=>{if(new URLSearchParams(location.hash.slice(1)).has('plan')){restoreSharedPlan();render();if(sharedStatus)toast(t(sharedStatus));}});
window.addEventListener('resize',()=>{syncSidebar();scheduleDraw();});
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&document.body.classList.contains('mega-open')){
    setMenu(false);$('#menuButton').focus();
  }
});
document.addEventListener('click',event=>{
  if(document.body.classList.contains('mega-open')&&!event.target.closest('#megaPanel,#menuButton'))setMenu(false);
});
window.addEventListener('beforeprint',drawChart);
window.addEventListener('afterprint',scheduleDraw);
initAccount($('#content'),render);loadAccount().then(()=>{accountLabel();if(activePage==='account'||activePage==='matcher')render();});
initMoney();restoreSharedPlan();render();enterPage();loadContent();loadMatcherRules();
if(sharedStatus)toast(t(sharedStatus));
