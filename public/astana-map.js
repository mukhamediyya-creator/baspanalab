import {named} from './logos.js';
import {ASTANA_FILTER_DEFAULTS,filterAstanaProjects,catalogCounts,hasMapPoint,safeSourceUrl,validateAstanaCatalog,eligiblePrimaryOffers} from './astana-map-model.js';
import {astanaText,classText,districtText} from './astana-map-i18n.js';
import {mortgage} from './finance.js';

const escapeHTML=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
let catalogPromise=null,librariesPromise=null;
const memory={filters:{...ASTANA_FILTER_DEFAULTS},selected:null,center:null,zoom:null,compare:[],cmp:{down:20,rate:15,years:20}};
const DEFAULT_CENTER=[51.13,71.43];
const script=url=>new Promise((resolve,reject)=>{
  const el=document.createElement('script');el.src=url;el.onload=resolve;el.onerror=()=>{el.remove();reject(Error('Map library'));};document.head.append(el);
});
function libraries(){
  if(!librariesPromise)librariesPromise=(async()=>{
    if(!window.L)await script('/vendor/leaflet.js');
    if(!window.L.markerClusterGroup)await script('/vendor/leaflet.markercluster.js');
    return window.L;
  })().catch(error=>{librariesPromise=null;throw error;});
  return librariesPromise;
}
function catalog(){
  if(!catalogPromise)catalogPromise=fetch('/astana-projects.json').then(response=>{
    if(!response.ok)throw Error('Catalog');return response.json();
  }).then(validateAstanaCatalog).catch(error=>{catalogPromise=null;throw error;});
  return catalogPromise;
}
export function setAstanaBudget(value){memory.filters.maxPrice=Number.isFinite(value)&&value>0?value:null;memory.selected=null;}
export function renderAstanaMap(lang){
  const t=key=>astanaText(key,lang);
  return `<section class="astana-explorer gis" id="astanaExplorer">
    <div class="gis-top"><div class="gis-title"><span class="astana-eyebrow">${t('kicker')}</span><h1>${t('title')}</h1></div><div class="astana-stats" id="astanaStats" aria-live="polite"><p>${t('loading')}</p></div></div>
    <div class="gis-shell" id="gisShell">
      <aside class="gis-side" aria-label="${t('search')}">
        <div class="gis-search">${Number.isFinite(memory.filters.maxPrice)?`<button type="button" class="gis-budget" data-astana-action="clearBudget">${t('budgetChip')} ${new Intl.NumberFormat(['kk-KZ','ru-RU','en-GB'][Math.max(0,['kk','ru','en'].indexOf(lang))]).format(memory.filters.maxPrice)} ₸ ×</button>`:''}<label class="sr-only" for="astanaQuery">${t('search')}</label><div class="astana-search-wrap"><i class="bx bx-search" aria-hidden="true"></i><input id="astanaQuery" type="search" placeholder="${t('searchHint')}" autocomplete="off" maxlength="120" value="${escapeHTML(memory.filters.query)}"></div>
          <details class="gis-filters"><summary>${t('filters')}</summary><div class="gis-filter-grid">
          ${[['Developer','developer','allDevelopers'],['Status','status','allStatuses'],['Class','housingClass','allClasses'],['District','district','allDistricts']].map(([id,label,all])=>`<div class="field"><label for="astana${id}">${t(label)}</label><select id="astana${id}"><option value="">${t(all)}</option></select></div>`).join('')}
          </div><div class="astana-filter-bottom"><label><input id="astanaInView" type="checkbox" ${memory.filters.inView?'checked':''}>${t('inView')}</label><label><input id="astanaLabels" type="checkbox" ${memory.filters.labels?'checked':''}>${t('labels')}</label><button type="button" class="button ghost small" data-astana-action="reset">${t('reset')}</button></div></details>
        </div>
        <div class="astana-result-bar"><strong id="astanaResultCount" role="status">${t('loading')}</strong><div class="astana-legend">${['completed','building','mixed','planned'].map(s=>`<span><i class="astana-dot status-${s}"></i>${t(s)}</span>`).join('')}</div></div>
        <div class="gis-scroll astana-results" aria-label="${t('results').replace('{count}','').replace('{mapped}','')}"><section class="astana-compare" id="astanaCompare" aria-label="${t('cmpTitle')}"></section><div id="astanaProjectList" class="astana-project-list"></div><button class="button astana-more" id="astanaMore" data-astana-action="more" hidden>${t('more')}</button></div>
      </aside>
      <div class="gis-map astana-map-column"><button type="button" class="gis-collapse" data-astana-action="side" aria-label="${t('togglePanel')}" aria-controls="gisShell"><i class="bx bx-chevron-left" aria-hidden="true"></i></button>
        <div class="astana-map-shell"><div id="astanaMap" class="astana-map" aria-label="${t('mapLabel')}"></div>
        <div class="astana-map-toolbar"><button type="button" class="gis-fab" data-astana-action="fit" title="${t('fit')}" aria-label="${t('fit')}"><i class="bx bx-target-lock" aria-hidden="true"></i></button><button type="button" class="gis-fab text" data-astana-action="city">${t('fullCity')}</button></div>
        <div class="astana-map-message" id="astanaMapMessage" role="status">${t('loading')}</div>
        <section id="astanaSelection" class="astana-selection" aria-live="polite" hidden></section></div>
      </div>
    </div>
    <p class="astana-inventory-note">${t('primaryOnly')}. ${t('scopeHint')} ${t('inventoryNote')}</p><details class="astana-methodology panel"><summary>${t('sources')}</summary><p>${t('coverage')}</p><p>${t('statusNote')}</p><p>${t('classNote')}</p><div id="astanaSourceList"></div><a class="button small" href="/astana-projects.json" download="BaspanaLab-Astana-projects.json">${t('download')}</a></details>
  </section>`;
}

// Returns an immediate disposer so route/language changes cannot attach a stale map.
export function mountAstanaMap(root,lang){
  let disposed=false,data=null,map=null,cluster=null,filtered=[],shown=60,markers=new Map(),tileErrors=0;
  const controller=new AbortController(),on={signal:controller.signal};
  const t=(key,values)=>astanaText(key,lang,values),esc=escapeHTML,$=s=>root.querySelector(s);
  const fmt=n=>new Intl.NumberFormat(['kk-KZ','ru-RU','en-GB'][Math.max(0,['kk','ru','en'].indexOf(lang))]).format(n);
  const unknownDeveloper=()=>t('unknownDeveloper');
  const badge=(value,isClass=false)=>`<span class="astana-badge ${isClass?'class-badge':'status-'+value}">${esc(isClass?classText(value,lang):t(value))}</span>`;
  const projectClassBadge=p=>p.housingClass==='unknown'&&p.registryClass?`<span class="astana-badge class-badge">${esc(p.registryClass)} · ${t('registryShort')}</span>`:badge(p.housingClass,true);
  const finishOptions=p=>[...new Set(eligiblePrimaryOffers(p).flatMap(o=>o.finishOptions?.length?o.finishOptions:['unknown']))];
  const finishLabel=p=>finishOptions(p).map(f=>t(f==='unknown'?'finishUnknown':f)).join(' / ');
  const saleLink=p=>{
    const official=safeSourceUrl(p.officialUrl),offer=safeSourceUrl(p.primarySaleUrl);
    return official||offer?`<a class="astana-developer-link" href="${esc(official||offer)}" target="_blank" rel="noopener noreferrer">${t(official?'officialSite':'offerSource')}</a>`:'';
  };
  const offerDate=value=>{
    if(!value)return '';
    if(!/^\d{4}-\d{2}-\d{2}/.test(value))return esc(value);
    const date=new Date(value);if(Number.isNaN(date.getTime()))return esc(value);if(lang==='kk')return date.getUTCDate()+' '+['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'][date.getUTCMonth()]+' '+date.getUTCFullYear();return new Intl.DateTimeFormat(['kk-KZ','ru-RU','en-GB'][Math.max(0,['kk','ru','en'].indexOf(lang))],{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(date);
  };
  function offerDetails(project){
    const offers=eligiblePrimaryOffers(project),dates=[...new Set(offers.map(o=>o.priceUpdatedAt).filter(Boolean))];
    return `<section class="astana-primary-details"><span class="astana-primary-badge">${t('primaryOnly')}</span><p><strong>${t('finishing')}:</strong> ${esc(finishLabel(project))}</p>${dates.length?`<p class="astana-offer-date">${t('saleAsOf')}: ${dates.map(offerDate).join(' · ')}</p>`:''}${saleLink(project)}<details class="astana-offer-phases"><summary>${t('primaryOffers')} (${offers.length})</summary><ul>${offers.map(o=>`<li><strong>${esc(o.name||project.name)}</strong><span>${t(o.status)} · ${(o.finishOptions?.length?o.finishOptions:['unknown']).map(f=>t(f==='unknown'?'finishUnknown':f)).join(' / ')}</span>${Number.isFinite(o.availableUnits)?`<span>${t('availableUnits')}: ${fmt(o.availableUnits)}</span>`:''}${o.completionLabel?`<span>${t('plannedCompletion')}: ${esc(o.completionLabel)}</span>`:''}${Number.isFinite(o.priceFrom)&&o.priceFrom>0?`<span>${t('priceFrom')}: ${fmt(o.priceFrom)} ₸</span>`:''}<a href="${esc(safeSourceUrl(o.saleEvidence.url))}" target="_blank" rel="noopener noreferrer">${t('developerOffer')}</a></li>`).join('')}</ul></details><p class="astana-offer-date">${t('inventoryNote')}</p></section>`;
  }
  const sourceLinks=project=>project.sources.map(s=>`<a href="${esc(safeSourceUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>`).join('');
  const bounds=()=>{if(!map)return null;const b=map.getBounds();return {south:b.getSouth(),north:b.getNorth(),west:b.getWest(),east:b.getEast()};};
  const message=(value,retry=false)=>{const box=$('#astanaMapMessage');box.hidden=!value;box.innerHTML=value?`${esc(value)}${retry?` <button class="button small" data-astana-action="retry">${t('retry')}</button>`:''}`:'';};

  function optionList(id,items,all,current){
    const select=$(id);select.innerHTML=`<option value="">${t(all)}</option>`+items.map(([value,label])=>`<option value="${esc(value)}">${esc(label)}</option>`).join('');select.value=current;
  }
  function setupCatalog(){
    const counts=catalogCounts(data.projects);
    $('#astanaStats').innerHTML=[['total','buildings'],['mapped','map'],['developers','building-house']].map(([key,icon])=>`<div><span class="astana-stat-icon"><i class="bx bx-${icon}" aria-hidden="true"></i></span><strong>${fmt(counts[key])}</strong><span>${t(key)}</span></div>`).join('');
    const developers=[...new Set(data.projects.map(p=>p.developer||'__unknown'))].sort((a,b)=>a.localeCompare(b));
    const districts=[...new Set(data.projects.map(p=>p.district||'__unknown'))].sort();
    optionList('#astanaDeveloper',developers.map(v=>[v,v==='__unknown'?unknownDeveloper():v]),'allDevelopers',memory.filters.developer);
    optionList('#astanaDistrict',districts.map(v=>[v,v==='__unknown'?t('unknownDistrict'):districtText(v,lang)]),'allDistricts',memory.filters.district);
    optionList('#astanaStatus',['building','completed','mixed','planned'].filter(s=>data.projects.some(p=>p.status===s)).map(v=>[v,t(v)]),'allStatuses',memory.filters.status);
    optionList('#astanaClass',[...['economy','comfort','business','premium','elite','mixed','unknown'].map(v=>[v,classText(v,lang)]),...['I','II','III','IV'].filter(v=>data.projects.some(p=>p.registryClass&&String(p.registryClass).startsWith(v))).map(v=>['registry:'+v,v+' · '+t('registryShort')])],'allClasses',memory.filters.housingClass);
    $('#astanaSourceList').innerHTML=`<p>${t('checked')}: <time datetime="${esc(data.collectedAt)}">${esc(data.collectedAt)}</time></p><ul>${data.sources.map(s=>`<li><a href="${esc(safeSourceUrl(s.url))}" target="_blank" rel="noopener noreferrer">${esc(s.name)}</a>${s.updatedAt?` · ${t('sourceUpdated')}: ${esc(s.updatedAt)}`:''}</li>`).join('')}</ul>`;
    renderResults(true);renderCompare();
  }

  const cmpHas=id=>memory.compare.includes(id);
  const cmpButton=id=>{const on=cmpHas(id),full=!on&&memory.compare.length>=3;return `<button type="button" class="astana-cmp-btn${on?' is-on':''}" data-astana-compare="${esc(id)}" aria-pressed="${on}"${full?' disabled title="'+esc(t('cmpFull'))+'"':''}>${on?'✓ '+t('cmpTitle'):t('cmpAdd')}</button>`;};
  const minPrice=p=>{const v=eligiblePrimaryOffers(p).map(o=>o.priceFrom).filter(n=>Number.isFinite(n)&&n>0);return v.length?Math.min(...v):null;};
  const doneLabels=p=>{const v=[...new Set(eligiblePrimaryOffers(p).map(o=>o.completionLabel).filter(Boolean))];if(!v.length&&p.completionLabel)v.push(p.completionLabel);return v;};
  const money=n=>fmt(Math.round(n))+' ₸';
  const cmpInputs=()=>`<div class="astana-cmp-inputs">${[['down','cmpDown',0,90,1],['rate','cmpRate',0,40,0.1],['years','cmpYears',1,30,1]].map(([k,l,min,max,step])=>`<label>${t(l)}<input type="number" data-astana-cmp-input="${k}" min="${min}" max="${max}" step="${step}" value="${memory.cmp[k]}" inputmode="decimal"></label>`).join('')}</div>`;
  function cmpValues(){
    const {down,rate,years}=memory.cmp;
    const ok=Number.isFinite(down)&&down>=0&&down<=90&&Number.isFinite(rate)&&rate>=0&&rate<=40&&Number.isFinite(years)&&years>=1&&years<=30;
    return memory.compare.map(id=>data.projects.find(p=>p.id===id)).filter(Boolean).map(p=>{
      const price=minPrice(p);
      return {p,price,done:doneLabels(p),pay:ok&&price?mortgage({price,down,rate,years}).payment:null};
    });
  }

  // Full-screen, Apple-style comparison: one column per development, one row per fact.
  let cmpOpener=null;
  const quarterKey=label=>{const m=String(label||'').match(/(IV|III|II|I|\d)\s*кв\.?\s*(\d{4})/);if(!m)return null;const q={I:1,II:2,III:3,IV:4}[m[1]]||Number(m[1]);return Number(m[2])*10+q;};
  const classLabel=p=>p.housingClass==='unknown'&&p.registryClass?p.registryClass+' · '+t('registryShort'):classText(p.housingClass,lang);
  function fullRows(){
    const {down,rate,years}=memory.cmp;
    const ok=Number.isFinite(down)&&down>=0&&down<=90&&Number.isFinite(rate)&&rate>=0&&rate<=40&&Number.isFinite(years)&&years>=1&&years<=30;
    return memory.compare.map(id=>data.projects.find(p=>p.id===id)).filter(Boolean).map(p=>{
      const offers=eligiblePrimaryOffers(p),prices=offers.map(o=>o.priceFrom).filter(n=>Number.isFinite(n)&&n>0);
      const price=prices.length?Math.min(...prices):null,max=prices.length?Math.max(...prices):null;
      const loan=ok&&price?mortgage({price,down,rate,years}):null;
      const done=doneLabels(p),keys=done.map(quarterKey).filter(Boolean);
      const dates=[...new Set(offers.map(o=>o.priceUpdatedAt).filter(Boolean))];
      return {p,price,max,loan,done,doneKey:keys.length?Math.min(...keys):null,offers:offers.length,dates};
    });
  }
  const bestOf=(rows,get)=>{const v=rows.map(get).filter(n=>Number.isFinite(n));return v.length>1?Math.min(...v):null;};
  function renderFullBody(){
    const box=$('#astanaCmpFullBody');if(!box)return;
    const rows=fullRows(),n=rows.length;
    const bPrice=bestOf(rows,r=>r.price),bPay=bestOf(rows,r=>r.loan?.payment),bDone=bestOf(rows,r=>r.doneKey);
    const chip=(on,key)=>on?`<span class="cmpx-chip">${t(key)}</span>`:'';
    const row=(label,fn,cls='')=>`<div class="cmpx-row ${cls}" style="--n:${n}">${rows.map(r=>`<div class="cmpx-cell"><span class="cmpx-label">${t(label)}</span>${fn(r)}</div>`).join('')}</div>`;
    const none=`<span class="cmpx-none">–</span>`;
    box.innerHTML=
      `<div class="cmpx-row cmpx-head" style="--n:${n}">${rows.map(r=>`<div class="cmpx-cell"><span class="cmpx-dev">${named(r.p.developer,esc(r.p.developer||unknownDeveloper()))}</span><h3>${esc(r.p.name)}</h3><p>${esc(r.p.address||t('unknownAddress'))}</p><div class="cmpx-tags">${badge(r.p.status)}</div><button type="button" class="cmpx-remove" data-astana-compare="${esc(r.p.id)}">${t('cmpRemove')}</button></div>`).join('')}</div>`
      +row('cmpPrice',r=>r.price?`<strong class="cmpx-big">${money(r.price)}</strong>${chip(bPrice!==null&&r.price===bPrice,'cmpCheapest')}`:`<span class="cmpx-none">${t('cmpPriceUnknown')}</span>`,'cmpx-hero')
      +row('cmpMonthly',r=>r.loan?`<strong class="cmpx-big">${money(r.loan.payment)}</strong>${chip(bPay!==null&&r.loan.payment===bPay,'cmpLowPay')}`:(r.price?none:`<span class="cmpx-none">${t('cmpNoPrice')}</span>`),'cmpx-hero')
      +row('cmpDeposit',r=>r.loan?`<strong class="cmpx-mid">${money(r.loan.deposit)}</strong>`:none)
      +row('cmpInterest',r=>r.loan?`<strong class="cmpx-mid">${money(r.loan.interest)}</strong>`:none)
      +row('cmpTotal',r=>r.loan?`<strong class="cmpx-mid">${money(r.loan.total)}</strong>`:none)
      +row('cmpDone',r=>r.done.length?`<strong class="cmpx-mid">${esc(r.done.slice(0,3).join(', '))}</strong>${chip(bDone!==null&&r.doneKey===bDone,'cmpEarliest')}`:`<span class="cmpx-none">${t('cmpNoDate')}</span>`)
      +row('cmpStatus',r=>`<strong class="cmpx-mid">${esc(t(r.p.status))}</strong>`)
      +row('cmpFinish',r=>`<span>${esc(finishLabel(r.p))}</span>`)
      +row('cmpClass',r=>`<span>${esc(classLabel(r.p))}</span>`)
      +row('cmpDistrict',r=>r.p.district?`<span>${esc(districtText(r.p.district,lang))}</span>`:none)
      +row('cmpOffers',r=>`<strong class="cmpx-mid">${fmt(r.offers)}</strong>`)
      +row('cmpRange',r=>r.price&&r.max&&r.max>r.price?`<span>${money(r.price)} – ${money(r.max)}</span>`:none)
      +row('cmpUpdated',r=>r.dates.length?`<span>${r.dates.map(offerDate).join(' · ')}</span>`:none)
      +`<div class="cmpx-row cmpx-foot" style="--n:${n}">${rows.map(r=>`<div class="cmpx-cell">${hasMapPoint(r.p)?`<button type="button" class="cmpx-link" data-astana-cmp-map="${esc(r.p.id)}">${t('cmpOpen')}</button>`:''}${saleLink(r.p)}</div>`).join('')}</div>`;
  }
  function openFull(opener){
    if(memory.compare.length<2)return;
    cmpOpener=opener||null;
    let m=$('#astanaCmpFull');if(m)m.remove();
    m=document.createElement('div');m.id='astanaCmpFull';m.className='cmpx';m.setAttribute('role','dialog');m.setAttribute('aria-modal','true');m.setAttribute('aria-labelledby','cmpxTitle');
    m.innerHTML=`<div class="cmpx-panel"><button type="button" class="cmpx-close" data-astana-action="cmpclose" aria-label="${esc(t('cmpClose'))}">×</button><h2 id="cmpxTitle">${t('cmpBig')}</h2><div class="cmpx-assume"><strong>${t('cmpAssume')}</strong>${cmpInputs()}</div><div id="astanaCmpFullBody"></div><p class="astana-cmp-note">${t('cmpNote')}</p></div>`;
    root.append(m);document.body.classList.add('astana-cmp-lock');renderFullBody();m.querySelector('.cmpx-close').focus();
  }
  function closeFull(){
    const m=$('#astanaCmpFull');if(!m)return;m.remove();document.body.classList.remove('astana-cmp-lock');
    if(cmpOpener&&cmpOpener.isConnected)cmpOpener.focus();cmpOpener=null;
  }
  document.addEventListener('keydown',e=>{if(e.key==='Escape')closeFull();},on);
  controller.signal.addEventListener('abort',()=>document.body.classList.remove('astana-cmp-lock'),{once:true});
  function renderCompareTable(){
    const box=$('#astanaCompareTable');if(!box)return;
    const rows=cmpValues();
    const prices=rows.map(r=>r.price).filter(Boolean),best=prices.length>1?Math.min(...prices):null;
    const cell=(r,fn)=>`<td>${fn(r)}</td>`;
    renderFullBody();
    box.innerHTML=`<table><thead><tr><th scope="col"><span class="sr-only">${t('cmpTitle')}</span></th>${rows.map(r=>`<th scope="col"><button type="button" class="astana-cmp-name" data-astana-select="${esc(r.p.id)}" title="${esc(t('cmpOpen'))}">${esc(r.p.name)}</button><span>${esc(r.p.developer||unknownDeveloper())}</span><button type="button" class="astana-cmp-x" data-astana-compare="${esc(r.p.id)}" aria-label="${esc(t('cmpRemove'))}">×</button></th>`).join('')}</tr></thead><tbody>
    <tr><th scope="row">${t('cmpPrice')}</th>${rows.map(r=>cell(r,x=>x.price?`<strong class="${best!==null&&x.price===best?'is-best':''}">${money(x.price)}</strong>`:`<span class="muted">${t('cmpNoPrice')}</span>`)).join('')}</tr>
    <tr><th scope="row">${t('cmpPay')}</th>${rows.map(r=>cell(r,x=>x.pay?`<strong>${money(x.pay)}</strong>`:`<span class="muted">${x.price?'–':t('cmpNoPrice')}</span>`)).join('')}</tr>
    <tr><th scope="row">${t('cmpDone')}</th>${rows.map(r=>cell(r,x=>x.done.length?esc(x.done.slice(0,3).join(', ')):`<span class="muted">${t('cmpNoDate')}</span>`)).join('')}</tr>
    <tr><th scope="row">${t('cmpStatus')}</th>${rows.map(r=>cell(r,x=>esc(t(x.p.status)))).join('')}</tr>
    </tbody></table>`;
  }
  function renderCompare(){
    const box=$('#astanaCompare');if(!box)return;
    if(!data)return;
    memory.compare=memory.compare.filter(id=>data.projects.some(p=>p.id===id));
    if(!memory.compare.length){box.innerHTML=`<p class="astana-cmp-hint">${t('cmpHint')}</p>`;return;}
    box.innerHTML=`<div class="astana-cmp-head"><h2>${t('cmpTitle')} · ${memory.compare.length}/3</h2><button type="button" class="astana-map-link" data-astana-action="cmpclear">${t('cmpClear')}</button></div>${cmpInputs()}<div class="astana-cmp-table" id="astanaCompareTable"></div>${memory.compare.length>=2?`<button type="button" class="astana-cmp-full" data-astana-action="cmpopen">${t('cmpFull2')}</button>`:''}<p class="astana-cmp-note">${t('cmpNote')}</p>`;
    renderCompareTable();
  }
  function toggleCompare(id){
    if(cmpHas(id))memory.compare=memory.compare.filter(x=>x!==id);
    else if(memory.compare.length<3)memory.compare.push(id);
    renderCompare();renderList();
    const sel=memory.selected&&data.projects.find(p=>p.id===memory.selected);if(sel&&!$('#astanaSelection').hidden)renderSelection(sel);
  }
  function renderList(animate=false){
    $('#astanaProjectList').innerHTML=filtered.length?filtered.slice(0,shown).map((p,i)=>`<article class="astana-project ${memory.selected===p.id?'is-selected':''}" style="--i:${Math.min(i,10)}" data-astana-project="${esc(p.id)}"><div class="astana-project-top"><span class="astana-project-company">${named(p.developer,esc(p.developer||unknownDeveloper()))}</span>${badge(p.status)}</div><h2><button type="button" data-astana-select="${esc(p.id)}">${esc(p.name)}</button></h2><p class="astana-address"><i class="bx bx-map" aria-hidden="true"></i>${esc(p.address||t('unknownAddress'))}</p><p class="astana-sale-seller">${t('primaryOnly')}</p><p class="astana-finish-line">${t('finishing')}: ${esc(finishLabel(p))}</p><p class="astana-card-price">${minPrice(p)?t('cmpFromPrice')+' <strong>'+money(minPrice(p))+'</strong>':'<span class="muted">'+t('cmpPriceUnknown')+'</span>'}</p><div class="astana-project-tags">${projectClassBadge(p)}${p.district?`<span>${esc(districtText(p.district,lang))}</span>`:''}</div><button type="button" class="astana-map-link" data-astana-select="${esc(p.id)}">${hasMapPoint(p)?t('showOnMap'):t('details')}</button>${saleLink(p)}${cmpButton(p.id)}</article>`).join(''):`<div class="astana-empty"><i class="bx bx-search-alt" aria-hidden="true"></i><p>${t('empty')}</p><button type="button" class="button small" data-astana-action="reset">${t('reset')}</button></div>`;
    $('#astanaMore').hidden=shown>=filtered.length;
    if(animate){const l=$('#astanaProjectList');l.classList.remove('animate');void l.offsetWidth;l.classList.add('animate');}
  }
  function renderResults(updateMap=false){
    if(!data||disposed)return;
    filtered=filterAstanaProjects(data.projects,memory.filters,bounds()).sort((a,b)=>a.name.localeCompare(b.name,lang));
    $('#astanaResultCount').textContent=t('results',{count:fmt(filtered.length),mapped:fmt(filtered.filter(hasMapPoint).length)});
    renderList(true);if(updateMap)renderMarkers();
    if(memory.selected&&!filtered.some(p=>p.id===memory.selected)){$('#astanaSelection').hidden=true;memory.selected=null;}
  }
  function label(project){
    const housingClass=project.housingClass==='unknown'&&project.registryClass?project.registryClass+' · '+t('registryShort'):classText(project.housingClass,lang);
    return `<strong>${esc(project.developer||unknownDeveloper())}</strong><span>${esc(project.name)}</span><span>${esc(housingClass)} · ${esc(t(project.status))}</span><span class="astana-label-sale">${t('primaryOnly')}</span>`;
  }
  function renderMarkers(){
    if(!map||!cluster)return;
    cluster.clearLayers();markers.clear();
    // View filtering affects the list. Keep all non-spatial matches in the map layer,
    // so panning does not repeatedly remove/recreate the very markers being inspected.
    const points=filterAstanaProjects(data.projects,{...memory.filters,inView:false}).filter(hasMapPoint);
    const L=window.L;
    const layers=points.map(p=>{
      const icon=L.divIcon({className:'astana-map-pin status-'+p.status,html:'<span class="pin-body"><i class="bx bx-buildings" aria-hidden="true"></i></span>',iconSize:[34,42],iconAnchor:[17,40],tooltipAnchor:[0,-38]});
      const marker=L.marker(p.coordinates,{icon,title:[p.name,p.developer,t(p.status),classText(p.housingClass,lang)].filter(Boolean).join(' · '),alt:p.name,keyboard:true});
      marker.bindTooltip(label(p),{permanent:memory.filters.labels,direction:'top',className:'astana-marker-label status-'+p.status,opacity:1});
      marker.bindPopup(`<div class="astana-popup"><span>${named(p.developer,esc(p.developer||unknownDeveloper()))}</span><h3>${esc(p.name)}</h3><div>${badge(p.status)} ${projectClassBadge(p)}</div><p>${esc(p.address||t('unknownAddress'))}</p><p class="astana-popup-finish">${t('primaryOnly')} · ${esc(finishLabel(p))}</p><button type="button" class="button small" data-astana-select="${esc(p.id)}">${t('details')}</button></div>`,{maxWidth:320,minWidth:230});
      marker.on('click',()=>selectProject(p.id,false));markers.set(p.id,marker);return marker;
    });
    cluster.addLayers(layers);
  }
  function renderSelection(project){
    const box=$('#astanaSelection');box.hidden=false;
    box.innerHTML=`<div class="astana-selection-top"><span>${t('selected')}</span><button type="button" class="icon-button" data-astana-action="close" aria-label="${t('close')}">×</button></div><span class="astana-project-company">${named(project.developer,esc(project.developer||unknownDeveloper()))}</span><h2>${esc(project.name)}</h2><div class="astana-project-tags">${badge(project.status)}${projectClassBadge(project)}</div><dl><div><dt>${t('address')}</dt><dd>${esc(project.address||t('unknownAddress'))}</dd></div>${project.district?`<div><dt>${t('district')}</dt><dd>${esc(districtText(project.district,lang))}</dd></div>`:''}${project.completionLabel?`<div><dt>${t('plannedCompletion')}</dt><dd>${esc(project.completionLabel)}</dd></div>`:''}${project.registryClass?`<div><dt>${t('registryClass')}</dt><dd>${esc(project.registryClass)}</dd></div>`:''}${project.statusLabel?`<div><dt>${t('sourceStatus')}</dt><dd>${esc(project.statusLabel)}</dd></div>`:''}</dl>${offerDetails(project)}<p>${cmpButton(project.id)}</p>${project.conflicts?.length?`<p class="astana-conflict">${t('conflict')}</p>`:''}${!hasMapPoint(project)?`<p>${t('noPoint')}</p>`:''}<div class="astana-detail-sources"><strong>${t('sources')}</strong>${sourceLinks(project)}</div><details class="astana-source-values"><summary>${t('sourceValues')}</summary><ul>${(project.sourceFacts||[]).map(f=>`<li><a href="${esc(safeSourceUrl(f.url))}" target="_blank" rel="noopener noreferrer">${esc(f.source)}</a>${f.statusLabel?' · '+esc(f.statusLabel):f.status?' · '+esc(t(f.status==='construction'?'building':f.status)):''}${f.housingClass?' · '+esc(classText(f.housingClass,lang)):''}${f.registryClass?' · '+esc(f.registryClass)+' ('+t('registryShort')+')':''}${f.developer?' · '+esc(f.developer):''}</li>`).join('')}</ul></details><p class="astana-detail-date">${t('checked')}: ${esc(data.collectedAt)}</p>`;
  }
  function selectProject(id,move=true){
    const project=data?.projects.find(p=>p.id===id);if(!project)return;
    memory.selected=id;renderSelection(project);
    root.querySelectorAll('[data-astana-project]').forEach(el=>el.classList.toggle('is-selected',el.dataset.astanaProject===id));
    const marker=markers.get(id);
    markers.forEach(m=>m._icon?.classList.remove('is-active'));
    if(move&&map&&marker){
      let done=false;const go=()=>{if(done||disposed)return;done=true;cluster.zoomToShowLayer(marker,()=>{if(disposed)return;marker._icon?.classList.add('is-active');});};
      map.once('moveend',go);map.flyTo(marker.getLatLng(),Math.max(map.getZoom(),15),{duration:.85});setTimeout(go,1400);
      $('#astanaMap').scrollIntoView({behavior:'smooth',block:'nearest'});
    }else marker?._icon?.classList.add('is-active');
    if(!marker&&move)$('#astanaSelection').scrollIntoView({behavior:'smooth',block:'nearest'});
  }
  function initMap(L){
    if(disposed)return;
    map=L.map($('#astanaMap'),{minZoom:10,maxZoom:19,scrollWheelZoom:true,wheelPxPerZoomLevel:90,zoomSnap:.5,zoomDelta:1,zoomControl:false,zoomAnimation:true,fadeAnimation:true,markerZoomAnimation:true}).setView(memory.center||DEFAULT_CENTER,memory.zoom||12);
    L.control.zoom({position:'bottomright',zoomInTitle:t('zoomIn'),zoomOutTitle:t('zoomOut')}).addTo(map);
    const tileConfig=data.mapTiles||{url:'https://tile.openstreetmap.org/{z}/{x}/{y}.png',attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener noreferrer">OpenStreetMap</a> contributors'};
    const tiles=L.tileLayer(tileConfig.url,{maxZoom:19,maxNativeZoom:19,detectRetina:true,keepBuffer:4,updateWhenZooming:false,attribution:tileConfig.attribution}).addTo(map);
    tiles.on('tileerror',()=>{if(++tileErrors>=3)message(t('tilesError'));});
    tiles.on('load',()=>{if(!tileErrors)message('');});
    cluster=L.markerClusterGroup({maxClusterRadius:65,showCoverageOnHover:false,spiderfyOnMaxZoom:true,removeOutsideVisibleBounds:true,animate:false,iconCreateFunction:group=>L.divIcon({html:`<span>${group.getChildCount()}</span>`,className:'astana-cluster',iconSize:[46,46]})});
    map.addLayer(cluster);renderMarkers();message('');
    const zoomLabels=()=>map.getContainer().classList.toggle('hide-labels',map.getZoom()<16);zoomLabels();map.on('zoomend',zoomLabels);
    map.on('moveend',()=>{const c=map.getCenter();memory.center=[c.lat,c.lng];memory.zoom=map.getZoom();if(memory.filters.inView){shown=60;renderResults(false);}});
    if(memory.selected){const p=data.projects.find(p=>p.id===memory.selected);if(p)renderSelection(p);}
    // The layout may settle after sidebar changes or a mobile orientation change.
    const observer=new ResizeObserver(()=>map?.invalidateSize({pan:false}));observer.observe($('#astanaMap'));
    controller.signal.addEventListener('abort',()=>observer.disconnect(),{once:true});
    renderResults(false);
  }
  function reset(){
    memory.filters={...ASTANA_FILTER_DEFAULTS};memory.selected=null;shown=60;
    $('#astanaQuery').value='';for(const id of ['Developer','Status','Class','District'])$('#astana'+id).value='';
    $('#astanaInView').checked=false;$('#astanaLabels').checked=true;$('#astanaSelection').hidden=true;
    renderResults(true);
  }
  root.addEventListener('input',event=>{const k=event.target.dataset?.astanaCmpInput;if(k){memory.cmp[k]=event.target.value===''?NaN:Number(event.target.value);root.querySelectorAll(`[data-astana-cmp-input="${k}"]`).forEach(i=>{if(i!==event.target)i.value=event.target.value;});renderCompareTable();return;}if(event.target.id==='astanaQuery'){memory.filters.query=event.target.value;shown=60;renderResults(true);}},on);
  root.addEventListener('change',event=>{
    const fields={astanaDeveloper:'developer',astanaStatus:'status',astanaClass:'housingClass',astanaDistrict:'district',astanaInView:'inView',astanaLabels:'labels'};
    const key=fields[event.target.id];if(!key)return;
    memory.filters[key]=event.target.type==='checkbox'?event.target.checked:event.target.value;shown=60;renderResults(true);
  },on);
  root.addEventListener('click',event=>{
    const button=event.target.closest('button');if(!button)return;
    if(button.dataset.astanaCompare){toggleCompare(button.dataset.astanaCompare);if($('#astanaCmpFull')){if(memory.compare.length<2)closeFull();else renderFullBody();}return;}
    if(button.dataset.astanaAction==='cmpopen'){openFull(button);return;}
    if(button.dataset.astanaAction==='cmpclose'){closeFull();return;}
    if(button.dataset.astanaCmpMap){const id=button.dataset.astanaCmpMap;closeFull();selectProject(id,true);return;}
    if(button.dataset.astanaAction==='cmpclear'){memory.compare=[];renderCompare();renderList();if(memory.selected&&!$('#astanaSelection').hidden)renderSelection(data.projects.find(p=>p.id===memory.selected));return;}
    if(button.dataset.astanaSelect){const fromPopup=!!button.closest('.astana-popup');selectProject(button.dataset.astanaSelect,!fromPopup);if(fromPopup)$('#astanaSelection').scrollIntoView({behavior:'smooth',block:'nearest'});return;}
    const action=button.dataset.astanaAction;
    if(action==='reset')reset();
    if(action==='clearBudget'){memory.filters.maxPrice=null;button.remove();shown=60;renderResults(true);}
    if(action==='side'){const sh=$('#gisShell');sh.classList.toggle('side-hidden');setTimeout(()=>map?.invalidateSize({animate:false}),340);}
    if(action==='more'){shown+=60;renderList();}
    if(action==='fit'&&map){const points=filtered.filter(hasMapPoint).map(p=>p.coordinates);if(points.length)map.fitBounds(points,{padding:[45,45],maxZoom:16});}
    if(action==='city'&&map)map.setView(DEFAULT_CENTER,12);
    if(action==='close'){$('#astanaSelection').hidden=true;memory.selected=null;map?.closePopup();renderList();}
    if(action==='retry'){if(!data)load();else libraries().then(initMap).catch(()=>message(t('mapError'),true));}
  },on);
  async function load(){
    const lib=libraries();lib.catch(()=>{});
    try{const result=await catalog();if(disposed)return;data=result;setupCatalog();}
    catch{if(!disposed){$('#astanaStats').innerHTML=`<p>${t('catalogError')}</p>`;$('#astanaResultCount').textContent=t('catalogError');message(t('catalogError'),true);}return;}
    try{const L=await lib;if(!disposed)initMap(L);}catch{if(!disposed)message(t('mapError'),true);}
  }
  load();
  return ()=>{disposed=true;controller.abort();if(map){const c=map.getCenter();memory.center=[c.lat,c.lng];memory.zoom=map.getZoom();map.remove();map=null;}};
}
