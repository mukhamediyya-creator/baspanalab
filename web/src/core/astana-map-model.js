// Catalog facts remain separate from loan calculations. No completion is inferred from a deadline.
export const ASTANA_FILTER_DEFAULTS = Object.freeze({query:'',developer:'',status:'',housingClass:'',district:'',inView:false,labels:true});
export const CONSTRUCTION_STATUSES = ['building','completed','mixed','planned','unknown'];
export const HOUSING_CLASSES = ['economy','comfort','business','premium','elite','mixed','unknown'];
export const PRIMARY_CATALOG_SCOPE='developer-primary';
export const ROUGH_FINISHES=['rough','improvedRough'];
// A company's development shown on the map with no evidence that apartments are on sale now.
export const PORTFOLIO_SCOPE='developer-portfolio';

// A building's age, a resale ad, or an unsold registry percentage cannot establish
// a live developer offer. Completed units additionally need a linked rough finish.
export function primaryOfferEligible(offer) {
  if(!offer||offer.market!=='primary'||offer.sellerType!=='developer'||offer.propertyType!=='apartment')return false;
  if(offer.availability!=='available'||offer.hasResidentialInventory!==true)return false;
  if(offer.availableUnits===0)return false;
  if(!['building','completed','planned'].includes(offer.status))return false;
  const proof=offer.saleEvidence;
  if(!proof||!['developer-inventory','developer-layouts','developer-offer'].includes(proof.kind)||!safeSourceUrl(proof.url)||!/^\d{4}-\d{2}-\d{2}$/.test(proof.checkedAt||''))return false;
  if(offer.status!=='completed')return true;
  const finishes=offer.finishOptions||[],finishProof=offer.finishEvidence;
  if(!finishes.some(f=>ROUGH_FINISHES.includes(f))||!finishProof||!safeSourceUrl(finishProof.url))return false;
  if(finishProof.kind==='unit-linked')return true;
  return finishProof.kind==='single-specification'&&finishes.length>0&&finishes.every(f=>ROUGH_FINISHES.includes(f));
}
export const eligiblePrimaryOffers=project=>(project.offers||[]).filter(primaryOfferEligible);
export function primaryProjectStatus(offers) {
  const statuses=new Set(offers.filter(primaryOfferEligible).map(offer=>offer.status));
  if(statuses.has('completed')&&(statuses.has('building')||statuses.has('planned')))return 'mixed';
  return statuses.has('building')?'building':statuses.has('completed')?'completed':statuses.has('planned')?'planned':'unknown';
}
export function isPrimarySaleProject(project) {
  return !!project?.developer&&project.catalogScope===PRIMARY_CATALOG_SCOPE&&eligiblePrimaryOffers(project).length>0;
}
export function isPortfolioProject(project) {
  return !!project?.developer&&project.catalogScope===PORTFOLIO_SCOPE&&Array.isArray(project.offers)&&project.offers.length===0;
}
export const isListedProject=project=>isPrimarySaleProject(project)||isPortfolioProject(project);
export function normalizeSearch(value) {
  return String(value ?? '').normalize('NFKD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
    .replace(/[ә]/g,'а').replace(/[ғ]/g,'г').replace(/[қ]/g,'к').replace(/[ң]/g,'н')
    .replace(/[ө]/g,'о').replace(/[ұү]/g,'у').replace(/[і]/g,'и').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
}
export function hasMapPoint(project) {
  const c=project.coordinates;
  return Array.isArray(c)&&c.length===2&&c.every(Number.isFinite)&&c[0]>=50.8&&c[0]<=51.55&&c[1]>=71&&c[1]<=72;
}
export function safeSourceUrl(value) {
  try {const u=new URL(value);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}
}
export function validateAstanaCatalog(data) {
  if(!data||data.schemaVersion!==2||data.catalogScope!==PRIMARY_CATALOG_SCOPE||!Array.isArray(data.projects)||!Array.isArray(data.sources))throw new Error('Invalid primary-sale catalog');
  const ids=new Set();
  for(const p of data.projects) {
    if(!p||typeof p.id!=='string'||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||!CONSTRUCTION_STATUSES.includes(p.status)||!HOUSING_CLASSES.includes(p.housingClass))throw new Error('Invalid project');
    if(p.coordinates!==null&&!hasMapPoint(p))throw new Error('Invalid map point: '+p.id);
    if(!Array.isArray(p.sources)||!p.sources.length||p.sources.some(s=>!safeSourceUrl(s.url)))throw new Error('Project source missing: '+p.id);
    if(!isPrimarySaleProject(p)||p.offers.some(o=>!primaryOfferEligible(o))||p.status!==primaryProjectStatus(p.offers))throw new Error('Non-primary offer in catalog: '+p.id);
    if(p.offers.some(o=>o.saleEvidence.checkedAt<data.collectedAt))throw new Error('Sale evidence older than the catalog: '+p.id);
    ids.add(p.id);
  }
  for(const p of data.portfolio??[]) {
    if(!p||typeof p.id!=='string'||ids.has(p.id)||typeof p.name!=='string'||!p.name.trim()||!['building','completed'].includes(p.status)||!HOUSING_CLASSES.includes(p.housingClass)||!isPortfolioProject(p))throw new Error('Invalid portfolio project');
    if(p.coordinates!==null&&!hasMapPoint(p))throw new Error('Invalid map point: '+p.id);
    if(!Array.isArray(p.sources)||!p.sources.length||p.sources.some(s=>!safeSourceUrl(s.url)))throw new Error('Project source missing: '+p.id);
    ids.add(p.id);
  }
  return data;
}
export function filterAstanaProjects(projects,filters,bounds=null) {
  const words=normalizeSearch(filters.query).split(' ').filter(Boolean);
  return projects.filter(p=>{
    if(!isListedProject(p))return false;
    if(filters.developer&&(p.developer||'__unknown')!==filters.developer)return false;
    if(filters.status&&p.status!==filters.status)return false;
    if(filters.housingClass?.startsWith('registry:')) {
      const roman=String(p.registryClass||'').toUpperCase().replace(/І/g,'I').match(/^(IV|III|II|I)\b/);
      if(roman?.[1]!==filters.housingClass.slice(9))return false;
    } else if(filters.housingClass&&p.housingClass!==filters.housingClass)return false;
    if(filters.district&&(p.district||'__unknown')!==filters.district)return false;
    if(Number.isFinite(filters.maxPrice)&&filters.maxPrice>0){const prices=eligiblePrimaryOffers(p).map(o=>o.priceFrom).filter(v=>Number.isFinite(v)&&v>0);if(!prices.length||Math.min(...prices)>filters.maxPrice)return false;}
    if(words.length){const hay=normalizeSearch([p.name,p.developer,p.address,p.district,...(p.aliases||[])].join(' '));if(!words.every(w=>hay.includes(w)))return false;}
    if(filters.inView&&bounds){if(!hasMapPoint(p))return false;const [lat,lng]=p.coordinates;if(lat<bounds.south||lat>bounds.north||lng<bounds.west||lng>bounds.east)return false;}
    return true;
  });
}
export function catalogCounts(projects) {
  const counts={total:projects.length,mapped:0,developers:new Set(),building:0,completed:0,mixed:0,planned:0,unknown:0};
  for(const p of projects){if(hasMapPoint(p))counts.mapped++;if(p.developer)counts.developers.add(p.developer);counts[p.status]++;}
  return {...counts,developers:counts.developers.size};
}
