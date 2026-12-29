import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {ASTANA_FILTER_DEFAULTS,filterAstanaProjects,validateAstanaCatalog,hasMapPoint,safeSourceUrl,catalogCounts,primaryOfferEligible,isPrimarySaleProject,isPortfolioProject,primaryProjectStatus} from '../web/src/core/astana-map-model.js';
import {astanaText,classText} from '../web/src/core/astana-map-i18n.js';
const data=JSON.parse(readFileSync(new URL('../web/public/astana-projects.json',import.meta.url)));
const filter=extra=>({...ASTANA_FILTER_DEFAULTS,...extra});
const offer=extra=>({id:'test-offer',status:'completed',market:'primary',sellerType:'developer',propertyType:'apartment',availability:'available',hasResidentialInventory:true,availableUnits:null,saleEvidence:{kind:'developer-offer',url:'https://developer.example/project',checkedAt:'2026-12-13'},finishOptions:['rough'],finishEvidence:{kind:'single-specification',url:'https://developer.example/finish'},...extra});

test('published catalogue contains only evidenced developer apartments and coherent dates',()=>{
 assert.equal(validateAstanaCatalog(data),data);assert.equal(data.catalogScope,'developer-primary');
 assert.ok(data.projects.length>50);assert.equal(new Set(data.projects.map(p=>p.id)).size,data.projects.length);
 const counts=catalogCounts(data.projects);assert.equal(counts.unknown,0);
 for(const p of data.projects){assert.ok(p.developer);assert.ok(p.sources.length);assert.ok(isPrimarySaleProject(p));assert.ok(p.offers.every(primaryOfferEligible));assert.equal(hasMapPoint(p),p.coordinates!==null);assert.equal(p.status,primaryProjectStatus(p.offers));}
});
test('resale, agents, commercial premises, sold/reserved and zero stock are excluded',()=>{
 for(const patch of [{market:'resale'},{sellerType:'agent'},{sellerType:'owner'},{propertyType:'commercial'},{propertyType:'parking'},{availability:'sold'},{availability:'reserved'},{availableUnits:0},{hasResidentialInventory:false},{saleEvidence:null}])assert.equal(primaryOfferEligible(offer(patch)),false,JSON.stringify(patch));
 assert.equal(primaryOfferEligible(offer()),true);
});
test('completed apartments require linked rough evidence, not a generic finish option',()=>{
 for(const finish of ['finished','preFinish','whiteBox','unknown'])assert.equal(primaryOfferEligible(offer({finishOptions:[finish]})),false,finish);
 assert.equal(primaryOfferEligible(offer({finishOptions:['rough','finished'],finishEvidence:{kind:'options-only',url:'https://developer.example/finish'}})),false);
 assert.equal(primaryOfferEligible(offer({finishEvidence:null})),false);
 assert.equal(primaryOfferEligible(offer({finishOptions:['improvedRough']})),true);
 assert.equal(primaryOfferEligible(offer({finishOptions:['rough','finished'],finishEvidence:{kind:'unit-linked',url:'https://developer.example/rough-unit'}})),true);
});
test('current construction and announced primary sale do not inherit completed-only rough restriction',()=>{
 assert.equal(primaryOfferEligible(offer({status:'building',finishOptions:['unknown'],finishEvidence:null})),true);
 assert.equal(primaryOfferEligible(offer({status:'planned',finishOptions:['preFinish'],finishEvidence:null})),true);
 assert.equal(primaryOfferEligible(offer({status:'unknown'})),false);
 assert.equal(primaryProjectStatus([offer({status:'building'}),offer({status:'completed',finishOptions:['finished']})]),'building');
 assert.equal(primaryProjectStatus([offer({status:'building'}),offer()]),'mixed');
});
test('old archives and documented zero-stock sources cannot return through reset or filtering',()=>{
 const archive={...data.projects[0],id:'old-archive',catalogScope:'all-buildings',offers:[]};
 assert.equal(filterAstanaProjects([archive],filter()).length,0);
 assert.throws(()=>validateAstanaCatalog({...data,schemaVersion:1,catalogScope:'all-buildings'}));
 const names=data.projects.map(p=>p.name.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''));
 for(const zero of ['newcitylife','salmancity','salmancity1','salmancity2','altynsaulet2','12месяцев'])assert.ok(!names.includes(zero),zero);
});
test('developer, status and class filters compose without widening primary-only scope',()=>{
 const sample=data.projects.find(p=>p.status==='completed'&&p.housingClass==='business');assert.ok(sample);
 const result=filterAstanaProjects(data.projects,filter({developer:sample.developer,status:sample.status,housingClass:sample.housingClass}));
 assert.ok(result.some(p=>p.id===sample.id));assert.ok(result.every(p=>p.developer===sample.developer&&p.status===sample.status&&p.housingClass===sample.housingClass));
 assert.equal(filterAstanaProjects(data.projects,filter({query:'nonexistent unique xyz987654'})).length,0);
});
test('text aliases, Kazakh letters, registry categories and viewport boundaries work',()=>{
 const p={...data.projects[0],name:'Қасым Аманжол',developer:'GBG',address:'Астана',aliases:['Qasym Avenue'],coordinates:[51.1,71.4],registryClass:'IV класс'};
 for(const query of ['КАСЫМ аманжол','qasym avenue','GBG Астана'])assert.equal(filterAstanaProjects([p],filter({query})).length,1);
 assert.equal(filterAstanaProjects([p],filter({housingClass:'registry:IV'})).length,1);
 const bounds={south:51.1,north:51.15,west:71.4,east:71.45};
 assert.equal(filterAstanaProjects([p,{...p,id:'unplaced',coordinates:null}],filter({inView:true}),bounds).length,1);
});
test('bad coordinates, duplicate IDs, non-primary offers and unsafe URLs are rejected',()=>{
 assert.equal(safeSourceUrl('javascript:alert(1)'),null);assert.equal(safeSourceUrl('data:text/html,hi'),null);
 assert.throws(()=>validateAstanaCatalog({...data,projects:[{...data.projects[0],coordinates:[43,76]}]}));
 assert.throws(()=>validateAstanaCatalog({...data,projects:[data.projects[0],data.projects[0]]}));
 assert.throws(()=>validateAstanaCatalog({...data,projects:[{...data.projects[0],offers:[offer({sellerType:'owner'})]}]}));
});
test('primary sale, finishing, statuses and stock labels exist in all three languages',()=>{
 for(const lang of ['kk','ru','en']){
  for(const key of ['title','intro','primaryOnly','scopeHint','coverage','finishing','rough','improvedRough','preFinish','whiteBox','finished','finishUnknown','officialSite','inventoryNote','completed','building'])assert.notEqual(astanaText(key,lang),key);
  for(const value of ['economy','comfort','business','premium','elite','unknown'])assert.ok(classText(value,lang).length);
  assert.ok(!astanaText('results',lang,{count:100,mapped:99}).includes('{'));
 }
});
test('unconfirmed company developments are listed apart and never counted as on sale',()=>{
 const portfolio=[{...data.projects[0],id:'test-portfolio',developer:'GBG',catalogScope:'developer-portfolio',offers:[]}];
 assert.equal(validateAstanaCatalog({...data,portfolio}).portfolio,portfolio);
 for(const p of portfolio){assert.equal(isPrimarySaleProject(p),false,p.id);assert.equal(isPortfolioProject(p),true,p.id);assert.equal(p.offers.length,0);}
 assert.ok(data.projects.every(p=>!isPortfolioProject(p)));
 const all=[...data.projects,...portfolio];
 const gbg=filterAstanaProjects(all,filter({query:'GBG'}));
 assert.ok(portfolio.every(p=>gbg.includes(p)));
 assert.ok(filterAstanaProjects(all,filter({query:'GBG',maxPrice:1e9})).every(p=>!isPortfolioProject(p)));
 assert.throws(()=>validateAstanaCatalog({...data,portfolio:[{...portfolio[0],offers:[offer()]}]}));
 assert.throws(()=>validateAstanaCatalog({...data,portfolio:[{...portfolio[0],id:data.projects[0].id}]}));
});

test('sold-out GBG developments are off the map',()=>{
 const gbg=JSON.parse(readFileSync(new URL('../data/astana-primary-sources/gbg.json',import.meta.url)));
 const ids=new Set([...data.projects,...data.portfolio].map(p=>p.id));
 assert.ok(gbg.sold.length);
 for(const p of gbg.sold)assert.ok(!ids.has('gbg-'+(p.slug??p.id)),p.name);
});
