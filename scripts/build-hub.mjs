// The Astana catalogue in a light form for the pages of developers and developments: one small file, no evidence trail.
// Flat sizes and lowest prices by rooms come from the Korter snapshot the catalogue is built from; GBG's from its own site.
import {readFileSync,writeFileSync} from 'node:fs';
import {eligiblePrimaryOffers,safeSourceUrl} from '../web/src/core/astana-map-model.js';
import {gbgDetails} from '../web/src/core/gbg-details.js';
import {projectSlugs} from '../web/src/core/hub.js';
const read=path=>JSON.parse(readFileSync(path,'utf8'));
const catalogue=read('web/public/astana-projects.json'),korter=read('data/astana-primary-sources/korter.json');
const raw=new Map((Array.isArray(korter)?korter:Object.values(korter).find(value=>Array.isArray(value)&&value.length>20)).map(project=>[project.id,project]));
const ROMAN={I:1,II:2,III:3,IV:4},GBG={'korter-4355':'kokjiek','gbg-ozat':'ozat'};
// Smallest and largest total area printed on GBG's own OZAT layouts, read on 30.12.2026. One 2-room sheet is headed
// 35.86, but its own table says 65.86, so it is not the smallest.
const OZAT_AREAS={1:[34.31,48.89],2:[49.92,74.25],3:[88.62,93.43]};
const quarter=label=>{const match=label?.match(/(IV|III|II|I|[1-4])\s*кв\.?\s*(\d{4})/);return match?Number(match[2])*10+(ROMAN[match[1]]??Number(match[1])):null};
const unique=values=>[...new Set(values.filter(value=>value!=null))];

/** [rooms, lowest price, smallest area, largest area] for every number of rooms still on sale. */
function unitsOf(id){
 const rows=(raw.get(id)?.unitTypes??[]).filter(unit=>unit.propertyType==='flat'&&!unit.allSold&&unit.roomCount>0&&unit.area?.minArea>0)
  .map(unit=>[unit.roomCount,unit.price?.minPrice||null,unit.area.minArea,unit.area.maxArea||unit.area.minArea]).sort((a,b)=>a[0]-b[0]);
 const own=gbgDetails[GBG[id]];if(!own)return rows;
 const counts=unique(own.plans.map(plan=>plan.rooms)).sort();
 return counts.map(rooms=>{
  const [least,most]=GBG[id]==='ozat'?OZAT_AREAS[rooms]:rows.find(row=>row[0]===rooms)?.slice(2)??[null,null],metre=Math.min(...own.plans.filter(plan=>plan.rooms===rooms&&plan.price).map(plan=>plan.price));
  return [rooms,least&&Number.isFinite(metre)?Math.round(least*metre):null,least,most];
 });
}
const slugs=projectSlugs(catalogue.projects);
const projects=catalogue.projects.map(project=>{
 const offers=eligiblePrimaryOffers(project),units=unitsOf(project.id),own=project.id in GBG;
 const prices=(own?units.map(unit=>unit[1]):offers.map(offer=>offer.priceFrom)).filter(price=>price>0);
 const labels=unique(offers.map(offer=>offer.completionLabel));
 return {
  id:project.id,slug:slugs.get(project.id),name:own?gbgDetails[GBG[project.id]].name:project.name,developer:project.developer,coordinates:project.coordinates,address:project.address,
  district:project.district,housingClass:project.housingClass,status:project.status,
  quarters:unique((labels.length?labels:[project.completionLabel]).map(quarter)).sort((a,b)=>a-b),
  finishes:unique(offers.flatMap(offer=>offer.finishOptions?.length?offer.finishOptions:['unknown'])),
  price:prices.length?Math.min(...prices):null,
  priceDay:own?'2026-12-29':unique(offers.filter(offer=>offer.priceFrom).map(offer=>offer.priceUpdatedAt?.slice(0,10))).sort().at(-1)??null,
  units,site:safeSourceUrl(project.officialUrl)||null,source:safeSourceUrl(project.primarySaleUrl)||safeSourceUrl(project.sources[0]?.url)||null
 };
});
const text=JSON.stringify({collectedAt:catalogue.collectedAt,projects});writeFileSync('web/public/hub.json',text);
console.log(`hub.json: ${projects.length} developments, ${projects.filter(project=>project.price).length} with a price, ${Math.round(text.length/1024)} KB`);
