import {MATCHER_CITIES,matchMortgages,validateMatcherProfile} from './matcher-engine.js';
import {named} from './logos.js';
import {matcherText,conditionText,reasonText,programmeNotes} from './matcher-i18n.js';
const esc=v=>String(v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const languageIndex=lang=>Math.max(0,['kk','ru','en'].indexOf(lang));
export const mt=(key,lang)=>matcherText[key]?.[languageIndex(lang)]??key;
const context=lang=>{
 const n=languageIndex(lang),locale=['kk-KZ','ru-RU','en-GB'][n];
 const number=v=>new Intl.NumberFormat(locale,{maximumFractionDigits:2}).format(v);
 return {n,t:key=>mt(key,lang),number,money:v=>new Intl.NumberFormat(locale,{maximumFractionDigits:0}).format(Math.ceil(v))+' ₸'};
};
export function matcherReason(check,lang){
 const {n,number,money}=context(lang),moneyKeys=['amount','required','limit','income','extraDown'];
 let value=reasonText[check.code]?.[n];
 if(check.code.endsWith('Unknown')){
  const label=conditionText[check.code.slice(0,-7)]?.[n]??mt('more',lang);
  value=['Нақтылау керек: ','Нужно уточнить: ','Confirm: '][n]+label+'.';
 }
 if(check.kind==='pass'){
  const base=check.code.slice(0,-4),label=conditionText[base]?.[n]??conditionText[base==='ageStart'?'ageStart':'market']?.[n];
  return ['Орындалды: ','Выполнено: ','Satisfied: '][n]+label;
 }
 return (value??mt('bankCalculation',lang)).replace(/\{(\w+)\}/g,(_,key)=>moneyKeys.includes(key)?money(check.params[key]):number(check.params[key]));
}
const limits={income:[1,1e9],debtPayments:[0,1e9],age:[18,100,1],children:[0,30,1],downPayment:[0,1e11],price:[1,1e11],years:[1,50,1],builtYear:[1800,new Date().getFullYear(),1],area:[1,10000],depositMonths:[0,1200,1],depositBalance:[0,1e11],assessment:[0,10000],householdIncome:[1,1e9]};
export function renderMatcher({profile:p,lang,rules,evaluated,loadFailed}){
 const {n,t}=context(lang);
 const numeric=(key,unit='',required=false,hint='')=>{
  const [min,max,step]=limits[key];
  return `<div class="field matcher-field"><label for="match-${key}">${t(key)}${required?' <span aria-hidden="true">*</span>':''}</label><div class="input-wrap"><input id="match-${key}" data-matcher-field="${key}" ${unit==='₸'?'type="text" data-money inputmode="numeric"':'type="number" inputmode="decimal"'} min="${min}" max="${max}" step="${step??'any'}" ${required?'required':''} value="${p[key]??''}" aria-describedby="match-error-${key}${hint?' match-hint-'+key:''}" autocomplete="off">${unit?`<span class="unit">${unit}</span>`:''}</div>${hint?`<p id="match-hint-${key}" class="form-note">${esc(hint)}</p>`:''}<span class="matcher-error" id="match-error-${key}"></span></div>`;
 };
 const select=(key,items)=>`<div class="field matcher-field"><label for="match-${key}">${t(key)}</label><select id="match-${key}" data-matcher-field="${key}" aria-describedby="match-error-${key}">${items.map(item=>{const [value,label]=Array.isArray(item)?item:[item,t(item)];return `<option value="${value}" ${p[key]===value?'selected':''}>${esc(label)}</option>`;}).join('')}</select><span class="matcher-error" id="match-error-${key}"></span></div>`;
 const tri=key=>select(key,['unknown','yes','no']);
 const checkbox=key=>`<label class="matcher-check" for="match-${key}"><input id="match-${key}" data-matcher-field="${key}" type="checkbox" ${p[key]?'checked':''}><span>${t(key)}</span><span class="matcher-error" id="match-error-${key}"></span></label>`;
 const yearUnit=t('yearUnit'),optional=t('optional');
 return `<div class="matcher-intro"><p>${t('privacy')}</p></div>
 <form id="matcherForm" class="matcher-form" novalidate>
 <div class="matcher-form-grid"><section class="panel"><h2>${t('finances')}</h2><div class="fields">${numeric('income','₸',true)}${numeric('debtPayments','₸',true)}${numeric('downPayment','₸',true,t('fundsHint'))}${numeric('years',yearUnit,true)}</div><p class="form-note">${t('dtiHint')}</p></section>
 <section class="panel"><h2>${t('home')}</h2><div class="fields">${numeric('price','₸',true)}${select('city',MATCHER_CITIES.map(c=>[c[0],c[n+1]]))}${select('market',['new','resale'])}${select('propertyKind',['apartment','house'])}${numeric('builtYear','',false,optional)}${numeric('area','m²',false,optional)}${tri('finished')}${select('settlement',[['city',t('cityType')],'mono','rural','district'])}</div></section>
 <section class="panel"><h2>${t('family')}</h2><div class="fields">${numeric('age',yearUnit,true)}${select('marital',['single','married','singleParent'])}${numeric('children','',true)}${select('citizenship',['unknown','citizen','kandas','resident','other'])}</div><div class="matcher-checks">${checkbox('neverOwned')}${checkbox('hasDeposit')}</div></section>
 <section class="panel"><h2>${t('more')}</h2><div class="fields">${tri('officialIncome6')}${tri('noHome18')}${tri('noHome60')}</div><p class="form-note">${t('familyHint')}</p></section></div>
 <details class="matcher-extra panel"><summary>${t('more')} <span>${t('optional')}</span></summary>
 <div class="matcher-form-grid"><div><div class="fields">${numeric('depositBalance','₸',false,optional)}${numeric('depositMonths',t('monthUnit'),false,optional)}${numeric('assessment','',false,optional)}${numeric('householdIncome','₸',false,optional)}${select('gender',['unspecified','female','male'])}${tri('activeMortgage')}${tri('previous72025')}</div></div>
 <div><div class="matcher-checks">${checkbox('military')}${checkbox('civilServant')}${checkbox('budgetWorker')}${checkbox('youngSpecialist')}${checkbox('socialQueue')}</div><div class="fields">${tri('housingPayments')}${tri('partnerProperty')}</div><p class="form-note">${t('statusNote')}</p></div></div></details>
 <div class="matcher-submit-row"><p id="matcher-form-errors" class="matcher-error" role="status"></p><button type="button" class="button" data-action="matcherReset">${t('reset')}</button><button type="submit" class="button primary" ${!rules?'disabled':''}>${t('submit')}</button></div></form>
 <div id="matcherResults" aria-live="polite">${renderMatcherResults({profile:p,lang,rules,evaluated,loadFailed})}</div>`;
}
export function renderMatcherResults({profile,lang,rules,evaluated,loadFailed}){
 const {n,t,number,money}=context(lang);
 if(!rules)return `<div class="panel matcher-empty" role="status"><p>${t(loadFailed?'loadError':'loading')}</p>${loadFailed?`<button class="button" data-action="matcherRetry">${t('retry')}</button>`:''}</div>`;
 const footer=`<div class="matcher-disclaimer"><p>${t('disclaimer')}</p><p>${t('dtiHint')}</p><span>${t('checked')}: ${rules.verifiedAt} · ${t('version')}: ${rules.version}</span></div>`;
 if(!evaluated)return `<section class="panel matcher-empty"><i class="bx bx-filter-alt" aria-hidden="true"></i><h2>${t('empty')}</h2><p>${t('emptyHint')}</p></section>${footer}`;
 const match=matchMortgages(profile,rules);
 if(!match.valid)return `<div class="panel matcher-empty"><h2>${t('errors')}</h2><p>${t('emptyHint')}</p></div>${footer}`;
 const range=(low,high)=>Math.abs(low-high)<0.01?money(high):money(low)+' – '+money(high);
 const metric=(label,value)=>`<div><dt>${t(label)}</dt><dd>${value}</dd></div>`;
 const card=result=>{
  const {program,estimate}=result;
  const reasons=result.checks.filter(c=>c.kind!=='pass'),passes=result.checks.filter(c=>c.kind==='pass');
  return `<article class="matcher-card matcher-${result.status}" data-match-program="${program.id}" data-match-status="${result.status}"><header><span>${named(program.bank)}</span><h3>${esc(program.name[lang]??program.name.kk)}</h3><span class="matcher-status">${t(result.status)}</span></header>
   <dl class="matcher-metrics">${metric('payment',estimate?range(estimate.low.payment,estimate.high.payment):t('bankCalculation'))}${metric('minDown',money(result.minDown)+' · '+number(result.downPercent)+'%')}${metric('interest',estimate?range(estimate.low.interest,estimate.high.interest):t('bankCalculation'))}${metric('term',number(result.years)+' '+t('yearUnit'))}</dl>
   <p class="matcher-rate">${t('rate')}: ${number(estimate?.minRate??program.rate.min)}${(estimate?.minRate??program.rate.min)!==(estimate?.maxRate??program.rate.max)?'–'+number(estimate?.maxRate??program.rate.max):''}% · ${t('gesv')}: ${esc(program.rate.gesv)}</p>
   ${estimate?`<p class="form-note">${t('dti')}: <strong>${number(estimate.debtRatio*100)}%</strong> · ${t('yourDown')}: ${money(profile.downPayment)}</p>`:''}
   ${reasons.length?`<ul class="matcher-reasons">${reasons.map(check=>`<li class="reason-${check.kind}">${esc(matcherReason(check,lang))}</li>`).join('')}</ul>`:`<p class="matcher-pass-note">${t('eligibleHint')}</p>`}
   <p class="form-note">${t(estimate?'calcHint':'stagedHint')}</p>
   <details class="matcher-sources"><summary>${t('sources')}</summary><ul>${passes.map(check=>`<li>${esc(matcherReason(check,lang))}</li>`).join('')}${(program.notes??[]).map(key=>`<li>${esc(programmeNotes[key]?.[n]??key)}</li>`).join('')}</ul>${program.sources.map(s=>`<a href="${esc(s.url)}" target="_blank" rel="noopener noreferrer">${esc(s.title)}</a>`).join('')}<p>${t('checked')}: ${esc(rules.verifiedAt)}</p></details></article>`;
 };
 return `<div class="matcher-results-head"><div><span class="matcher-kicker">${t('capacity')}</span><strong>${money(match.availablePayment)} / ${['ай','мес.','month'][n]}</strong></div><button class="button primary" data-action="save">${t('save')}</button></div>
 <p class="matcher-sort-note">${t('sortHint')}</p>
 <div class="matcher-group-counts">${['eligible','conditional','ineligible'].map(status=>`<a href="#matcher-${status}" data-matcher-jump="${status}" class="count-${status}"><strong>${match.groups[status].length}</strong><span>${t(status)}</span></a>`).join('')}</div>
 ${['eligible','conditional','ineligible'].map(status=>`<section class="matcher-group" id="matcher-${status}"><header><h2>${t(status)} <span>${match.groups[status].length}</span></h2><p>${t(status+'Hint')}</p></header>${match.groups[status].length?`<div class="matcher-card-grid">${match.groups[status].map(card).join('')}</div>`:`<p class="matcher-no-items">${t('none')}</p>`}</section>`).join('')}
 ${footer}<div class="matcher-bottom-actions"><button class="button primary" data-action="save">${t('save')}</button><a class="button" href="/mortgage-rules.json" download="BaspanaLab-mortgage-rules.json">${t('ruleDownload')}</a></div>`;
}
export function displayMatcherErrors(profile,lang,show){
 const errors=show?validateMatcherProfile(profile):[];
 document.querySelectorAll('[data-matcher-field]').forEach(el=>{
  const error=errors.find(e=>e.field===el.dataset.matcherField),box=document.getElementById('match-error-'+el.dataset.matcherField);
  el.setAttribute('aria-invalid',String(!!error));if(box)box.textContent=error?mt(error.code==='householdIncome'?'householdIncomeError':error.code,lang):'';
 });
 const summary=document.getElementById('matcher-form-errors');if(summary)summary.textContent=errors.length?mt('errors',lang):'';
}
