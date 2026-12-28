// Only evidenced PRIMARY developer apartments are publishable. Archive snapshots
// may enrich identity/coordinates, but can never establish stock or finishing.
import {readFileSync,writeFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {join,dirname} from 'node:path';
import {primaryOfferEligible,primaryProjectStatus,validateAstanaCatalog,hasMapPoint} from '../web/src/core/astana-map-model.js';

const root=join(dirname(fileURLToPath(import.meta.url)),'..');
const read=name=>JSON.parse(readFileSync(join(root,name),'utf8'));
const checkedAt='2026-12-13';
const korter=read('data/astana-primary-sources/korter.json');
const kn=read('data/astana-primary-sources/kn.json');
const ulytau=read('data/astana-primary-sources/ulytau.json');
const oldKn=read('data/astana-sources/kn.json').projects;
const coordinateSupplements=read('data/astana-primary-sources/coordinates.json');
const translit={'а':'a','б':'b','в':'v','г':'g','д':'d','е':'e','ё':'e','ж':'j','з':'z','и':'i','й':'i','к':'k','л':'l','м':'m','н':'n','о':'o','п':'p','р':'r','с':'s','т':'t','у':'u','ф':'f','х':'h','ц':'ts','ч':'ch','ш':'sh','щ':'sh','ы':'y','ь':'','ъ':'','э':'e','ю':'yu','я':'ya','ә':'a','ғ':'g','қ':'k','ң':'n','ө':'o','ұ':'u','ү':'u','і':'i'};
const cleanName=name=>name.replace(/^(?:жк|мжк|тжк|бигвилль|bigville)(?:[\s«"“]+|$)/iu,'').trim().replace(/^[«"“]+|[»"”]+$/g,'');
const key=value=>[...String(value||'').toLowerCase().normalize('NFKD')].map(c=>translit[c]??c).join('').replace(/zh/g,'j').replace(/q/g,'k').replace(/[^a-z0-9]/g,'');
const nameKey=value=>key(cleanName(value));
const pointDistance=(a,b)=>a&&b?Math.hypot((a[0]-b[0])*111195,(a[1]-b[1])*70000):null;
const usablePrice=value=>Number.isFinite(value)&&value>=1000000?value:null;
const statuses={construction:'building',building:'building',ready:'completed',built:'completed',completed:'completed',commissioned:'completed',planned:'planned',not_started:'planned'};
const housingClass=value=>({эконом:'economy',комфорт:'comfort','комфорт+':'comfort',comfort_plus:'comfort',бизнес:'business','бизнес+':'business',business_plus:'business',элит:'elite',элитный:'elite',премиум:'premium',premium:'premium',elite:'elite',business:'business',comfort:'comfort',economy:'economy'})[String(value||'').toLowerCase()]||'unknown';
const district=value=>({Алматы:'Almaty',Алматинский:'Almaty',Нура:'Nura','Нұра':'Nura',Нуринский:'Nura',Есиль:'Yesil',Есильский:'Yesil','Есіл':'Yesil',Сарыарка:'Saryarka',Сарыаркинский:'Saryarka',Байконур:'Baikonur',Байконурский:'Baikonur',Сарайшык:'Saraishyk','Сарайшық':'Saraishyk'})[value]||null;
const canonicalDeveloper=name=>{
 const k=key(name);return ['gbg','grandbuildinggroup','gbggrandbuildinggroup'].includes(k)?'GBG · Grand Building Group':['bazis','bazisa'].includes(k)?'BAZIS-A':k==='ulytaugroup'?'Ulytau Group':k==='bigroup'?'BI Group':name;
};
const source=(name,url,date=checkedAt)=>({name,url,checkedAt:date});
const excluded=[];
const candidates=[];
const rawByName=new Map(korter.projects.map(p=>[nameKey(p.name),p]));

function base(raw,{id,name,developer,coordinates,address,sourceName,sourceUrl,officialUrl,classValue}) {
 const cleaned=cleanName(name)||name,k=nameKey(cleaned);
 const pointValid=hasMapPoint({coordinates});
 const priorMatches=oldKn.filter(p=>nameKey(p.name)===k);
 const previous=pointValid?priorMatches.find(p=>pointDistance(coordinates,[p.lat,p.lng])<700):priorMatches.length===1?priorMatches[0]:null;
 const record={id,name:cleaned,developer:canonicalDeveloper(developer),coordinates:coordinates||null,address:address||null,
  district:district(raw.subLocality?.nominative||raw.district)||district(previous?.district),
  housingClass:housingClass(classValue),registryClass:null,status:'unknown',catalogScope:'developer-primary',offers:[],
  officialUrl:officialUrl||null,primarySaleUrl:sourceUrl,sources:[source(sourceName,sourceUrl)],
  fieldSources:{name:sourceUrl,developer:sourceUrl,coordinates:sourceUrl,address:sourceUrl,status:sourceUrl,housingClass:sourceUrl,saleStatus:sourceUrl,finish:sourceUrl},
  sourceFacts:[],conflicts:[],aliases:[],completionLabel:null};
 if(!hasMapPoint(record))record.coordinates=null;
 const supplement=coordinateSupplements.find(p=>nameKey(p.name)===k);
 if(!record.coordinates&&supplement&&hasMapPoint(supplement)){record.coordinates=supplement.coordinates;record.fieldSources.coordinates=supplement.sourceUrl;record.sources.push(source('developers.kz · exact project coordinates',supplement.sourceUrl,supplement.checkedAt));}
 if(!record.coordinates&&previous){const point=[Number(previous.lat),Number(previous.lng)];if(hasMapPoint({coordinates:point})){record.coordinates=point;record.fieldSources.coordinates=previous.sourceUrl;record.sources.push(source('KN.kz · exact named project coordinates',previous.sourceUrl,previous.checkedAt||'2026-12-12'));}}
 if(record.housingClass==='unknown'&&previous?.housingClass){record.housingClass=housingClass(previous.housingClass);record.fieldSources.housingClass=previous.sourceUrl;record.sources.push(source('KN.kz · housing class',previous.sourceUrl,previous.checkedAt||'2026-12-12'));}
 return record;
}
function add(record,priority) {
 record.offers=record.offers.filter(primaryOfferEligible);
 if(!record.offers.length){excluded.push({id:record.id,name:record.name,reason:'no qualifying developer apartment offers'});return;}
 record.status=primaryProjectStatus(record.offers);
 record.completionLabel=[...new Set(record.offers.map(o=>o.completionLabel).filter(Boolean))].join(' · ')||null;
 record._priority=priority;candidates.push(record);
}

for(const raw of korter.projects){
 const evidence=raw.primarySaleEvidence;
 if(raw.isDeleted||raw.salesStatus!=='available'||!evidence?.hasDeveloperFlatOfferWidget||!evidence.unsoldFlatUnitTypeCount||raw.mainGeoObjectId!==1){excluded.push({id:raw.id,name:raw.name,reason:'no active developer flat offer widget / wrong city'});continue;}
 const record=base(raw,{id:raw.id,name:raw.name,developer:raw.developers.map(d=>d.name).join(', '),coordinates:raw.coordinates,address:raw.address,sourceName:'Korter · developer apartments',sourceUrl:raw.sourceUrl,officialUrl:raw.officialUrl,classValue:raw.housingClassRaw});
 const finishOptions=raw.finishProof?.categories?.length?raw.finishProof.categories:['unknown'];
 record.sourceFacts.push({source:'Korter',url:raw.sourceUrl,statusLabel:raw.constructionStatus,finish:raw.finishRaw?.join(' / '),saleStatus:raw.salesStatus,priceUpdatedAt:raw.priceUpdatedAt});
 for(const h of raw.houses||[]){
  // Project flat widget plus a house's explicit available flag is sufficient when
  // a site does not link every layout to the house. Counts remain unknown in that case.
  if(h.salesStatus!=='available'||!statuses[h.constructionStatus])continue;
  const directHouse=!!h.hasPrimarySaleEvidence;
  record.offers.push({id:'korter-house-'+h.houseId,name:h.name,status:statuses[h.constructionStatus],market:'primary',sellerType:'developer',propertyType:'apartment',availability:'available',hasResidentialInventory:true,
   availableUnits:h.availabilityEvidence?.apartmentCountIsKnown&&h.apartmentsCount>0?h.apartmentsCount:null,
   availabilityBasis:directHouse?'house-linked-developer-layout':'project-flat-widget-and-house-available-flag',
   saleEvidence:{kind:'developer-layouts',url:directHouse?h.sourceUrl:evidence.evidenceUrl||evidence.sourceUrl,checkedAt},
   finishOptions,finishEvidence:{kind:raw.finishProof?.singleRoughSpec?'single-specification':'options-only',url:raw.finishProof?.sourceUrl||raw.sourceUrl},
   finishRaw:raw.finishRaw?.join(' / ')||null,priceFrom:usablePrice(h.minPrice),priceUpdatedAt:raw.priceUpdatedAt||null,completionLabel:h.completionLabel||null});
 }
 add(record,80);
}

for(const raw of kn.projects){
 if(!raw.eligible||raw.sellerType!=='developer'||!raw.activeDeveloperStatement||!raw.hasResidentialDeveloperOffers||raw.noDeveloperOffersStatement)continue;
 const matching=rawByName.get(nameKey(raw.name));
 // A ready-only rough claim contradicted by a current apartment specification is
 // insufficient to show that ready rough stock is still available.
 if(raw.status==='completed'&&matching?.finishProof&&!matching.finishProof.singleRoughSpec){excluded.push({id:raw.id,name:raw.name,reason:'completed rough claim conflicts with current apartment finishing specification'});continue;}
 const record=base(raw,{id:raw.id,name:raw.name,developer:raw.developer,coordinates:raw.coordinates,address:raw.address,sourceName:'KN.kz · developer apartment offers',sourceUrl:raw.sourceUrl,officialUrl:raw.officialUrl,classValue:raw.housingClass});
 record.offers=[{id:raw.id+'-offer',name:raw.name,status:statuses[raw.status]||raw.status,market:'primary',sellerType:'developer',propertyType:'apartment',availability:'available',hasResidentialInventory:true,availableUnits:null,
  availabilityBasis:'explicit-developer-statement-and-separate-residential-offer-block',saleEvidence:{kind:'developer-offer',url:raw.sourceUrl,checkedAt},
  finishOptions:raw.finishRoughOnly?['rough']:raw.finishCategories?.length?raw.finishCategories:['unknown'],finishEvidence:{kind:raw.finishRoughOnly?'single-specification':'options-only',url:raw.sourceUrl},finishRaw:raw.finish||null,
  priceUpdatedAt:raw.offersAsOf||raw.offersAsOfLabel||null,priceFrom:null,completionLabel:null}];
 record.sourceFacts=[{source:'KN.kz',url:raw.sourceUrl,statusLabel:raw.statusLabel,finish:raw.finish,saleStatus:raw.saleStatus,priceUpdatedAt:raw.offersAsOf||raw.offersAsOfLabel}];
 add(record,60);
}

const officialNoStock=(ulytau.negativeControls||[]).filter(p=>p.availableApartments===0);
for(const raw of ulytau.projects){
 const count=raw.usableAvailableApartments??raw.availableApartments;
 if(raw.include===false||raw.salesStatus!=='active'||!Number.isFinite(count)||count<=0){excluded.push({id:'ulytau-'+raw.code,name:raw.name,reason:'no usable available developer apartments'});continue;}
 const coordinate=raw.coordinates?[Number(raw.coordinates.lat),Number(raw.coordinates.lng)]:null;
 const record=base(raw,{id:'ulytau-'+raw.code,name:raw.name,developer:raw.developer,coordinates:coordinate,address:raw.address,sourceName:'Ulytau · official apartment stock',sourceUrl:raw.sourceUrl,officialUrl:raw.officialProjectUrl,classValue:raw.class});
 const finish=raw.finish||'unknown';
 record.offers=[{id:'ulytau-'+raw.code+'-stock',name:raw.name,status:statuses[raw.construction.statusCode]||'unknown',market:'primary',sellerType:'developer',propertyType:'apartment',availability:'available',hasResidentialInventory:true,availableUnits:count,
  availabilityBasis:'official-available-residential-units-excluding-reserved-and-sold',saleEvidence:{kind:'developer-inventory',url:raw.sourceUrl,checkedAt},
  finishOptions:[finish],finishEvidence:raw.finishEvidence?{kind:'single-specification',url:raw.finishEvidence.sourceUrl}:null,
  finishRaw:raw.finishEvidence?.value||null,priceUpdatedAt:checkedAt,priceFrom:usablePrice(raw.minUsablePrice??raw.minAvailablePrice),completionLabel:raw.construction.year?`${raw.construction.quarter||''} кв. ${raw.construction.year}`:null}];
 if(raw.coordinateEvidence?.sourceUrl){record.fieldSources.coordinates=raw.coordinateEvidence.sourceUrl;record.sources.push(source('Homeportal · exact phase coordinates',raw.coordinateEvidence.sourceUrl));}
 if(raw.finishEvidence?.sourceUrl){record.fieldSources.finish=raw.finishEvidence.sourceUrl;record.sources.push(source('Homeportal · phase finishing specification',raw.finishEvidence.sourceUrl));}
 record.sourceFacts=[{source:'Ulytau',url:raw.sourceUrl,statusLabel:raw.construction.statusCode,finish:raw.finishEvidence?.value,saleStatus:'available',availableUnits:count}];
 add(record,100);
}

// Group only matching named projects near the same point. Conflicting sources
// never create an artificial 'mixed' construction status: one offer set wins.
const projects=[];
for(const p of candidates.sort((a,b)=>b._priority-a._priority)){
 const k=nameKey(p.name);
 const old=projects.find(r=>{
  const rKey=nameKey(r.name),sameCompany=key(r.developer)===key(p.developer);
  const sameAltynFamily=sameCompany&&key(r.developer)==='ulytaugroup'&&['altynsaulet','altynsaulet3'].includes(k)&&['altynsaulet','altynsaulet3'].includes(rKey);
  return (rKey===k||sameAltynFamily)&&((pointDistance(r.coordinates,p.coordinates)??0)<800||(sameCompany&&r._priority===100));
 });
 if(!old){projects.push(p);continue;}
 old.sources.push(...p.sources);old.sourceFacts.push(...p.sourceFacts);
 old.aliases.push(p.name,...p.aliases);
 if(!old.officialUrl&&p.officialUrl)old.officialUrl=p.officialUrl;
 if(!old.district)old.district=p.district;
 if(!old.coordinates){old.coordinates=p.coordinates;old.fieldSources.coordinates=p.fieldSources.coordinates;}
 if(old.status!==p.status)old.conflicts.push({field:'status',source:p.sources[0].name,value:p.status});
}

// Exact official zero-stock phases are authoritative. A whole parent project is
// excluded only when its known official phases are all zero and none are positive.
for(let i=projects.length-1;i>=0;i--){
 const p=projects[i],k=nameKey(p.name);
 const zero=officialNoStock.find(z=>nameKey(z.name)===k);
 const salmanParent=k==='salmancity'&&officialNoStock.some(z=>nameKey(z.name)==='salmancity1')&&officialNoStock.some(z=>nameKey(z.name)==='salmancity2');
 if(zero||salmanParent){excluded.push({id:p.id,name:p.name,reason:'official current apartment stock is zero',sourceUrl:(zero||officialNoStock.find(z=>nameKey(z.name).startsWith('salmancity'))).sourceUrl});projects.splice(i,1);}
}
// GBG's own pages. A development enters the sale list only with a priced apartment layout there;
// the rest are published separately and labelled as unconfirmed, never as for sale.
const gbg=read('data/astana-primary-sources/gbg.json');
const gbgName=canonicalDeveloper(gbg.developer);
const gbgSource=(name,url)=>source(name,url,gbg.checkedAt);
const gbgRecord=(p,{id,url,sourceName,scope})=>({id,name:p.name,developer:gbgName,coordinates:p.coordinates,address:p.address,district:p.district,
 housingClass:p.housingClass,registryClass:null,status:'unknown',catalogScope:scope,offers:[],officialUrl:url.startsWith('https://gbg.kz/')?url:null,primarySaleUrl:url,
 sources:[gbgSource(sourceName,url),gbgSource(new URL(p.coordinatesUrl).hostname.replace(/^www\./,'')+' · project coordinates',p.coordinatesUrl)],fieldSources:{name:url,developer:url,address:url,coordinates:p.coordinatesUrl},
 sourceFacts:[],conflicts:[],aliases:[],completionLabel:null});
for(const p of gbg.onSale){
 const url='https://gbg.kz/en/new-residential/'+p.slug;
 const record=gbgRecord(p,{id:'gbg-'+p.slug,url,sourceName:'GBG · official apartment layouts',scope:'developer-primary'});
 record.offers=[{id:record.id+'-layouts',name:p.name,status:'building',market:'primary',sellerType:'developer',propertyType:'apartment',availability:'available',hasResidentialInventory:true,availableUnits:null,
  availabilityBasis:'official-priced-apartment-layouts',saleEvidence:{kind:'developer-layouts',url,checkedAt:gbg.checkedAt},
  finishOptions:['rough'],finishEvidence:{kind:'single-specification',url},finishRaw:'черновая',priceFrom:null,priceUpdatedAt:null,completionLabel:p.completionLabel}];
 record.status='building';record.completionLabel=p.completionLabel;
 projects.push(record);
}
const portfolio=gbg.portfolio.map(p=>({...gbgRecord(p,{id:'gbg-'+p.id,url:p.url,sourceName:p.url.startsWith('https://gbg.kz/')?'GBG · official project page':'Korter · project page',scope:'developer-portfolio'}),
 status:p.status,checkedAt:gbg.checkedAt,...(p.coordinatesApproximate?{coordinatesApproximate:true}:{})}));

for(const p of projects){
 delete p._priority;
 p.sources=[...new Map(p.sources.map(s=>[s.url,s])).values()];p.aliases=[...new Set(p.aliases.filter(n=>n!==p.name))];
}
projects.sort((a,b)=>a.name.localeCompare(b.name,'ru'));
const data={schemaVersion:2,catalogScope:'developer-primary',version:'2026-12-13.1',collectedAt:checkedAt,
 sources:[source('Korter · fresh developer apartment widgets','https://korter.kz/новостройки-астаны'),source('KN.kz · separate developer apartment offers','https://www.kn.kz/zhilye-kompleksy/search/astana'),source('Ulytau · official available apartment inventory','https://property.ulytau-group.kz/projects'),source('Homeportal · exact phase finishing and coordinates','https://homeportal.kz/ru/'),source('developers.kz · project coordinates only','https://developers.kz/market/astana'),gbgSource('GBG · official project pages','https://gbg.kz/en/new-residential')],
 coverage:{unit:'project or explicitly named phase with qualifying primary developer offers',archiveIncluded:false,completedPolicy:'rough/improved rough only, linked finish evidence required',sourcesChecked:{korter:korter.projects.length,kn:kn.projects.length,official:ulytau.projects.length},note:'Published primary-sale evidence snapshot; live apartment stock must be confirmed with the developer.'},projects,portfolio};
validateAstanaCatalog(data);
const audit={checkedAt,catalogScope:data.catalogScope,records:projects.length,mapped:projects.filter(hasMapPoint).length,companies:new Set(projects.map(p=>p.developer)).size,
 portfolio:portfolio.length,statuses:Object.fromEntries(['building','completed','mixed','planned'].map(s=>[s,projects.filter(p=>p.status===s).length])),qualifyingOffers:projects.reduce((sum,p)=>sum+p.offers.length,0),excluded};
writeFileSync(join(root,'web/public/astana-projects.json'),JSON.stringify(data,null,2)+'\n');
writeFileSync(join(root,'docs/astana-data-audit.json'),JSON.stringify(audit,null,2)+'\n');
console.log(JSON.stringify({...audit,excluded:audit.excluded.length},null,2));
