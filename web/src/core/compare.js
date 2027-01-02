// The rules of every comparison on the site. Visitors pick any homes; a GBG one is always among them, and they choose which: the owner's decision of 31.12.2026.
import {hasOwnPage} from './hub.js';
export const COMPARE_LIMIT=4;
/** Companies whose flats can be put next to GBG's, in the order they are shown. */
export const OTHERS=['BI Group','BAZIS-A','Svoy Dom','Sensata Group','SAT-NS','NAK'];
/** GBG has flats of these sizes, so only these are offered on the other side. */
const ROOMS=[1,2,3];

/** A pick is a development id, or "id:rooms" for one kind of flat in it. */
export const flatKey=(id,rooms)=>`${id}:${rooms}`;
export const isOwn=key=>hasOwnPage({id:key.split(':')[0]});
/** Adds or removes a pick. Until a GBG home is picked, the last place is left for the one the visitor chooses. */
export function toggleChoice(list,key,limit=COMPARE_LIMIT){
 if(list.includes(key))return list.filter(item=>item!==key);
 const room=isOwn(key)||list.some(isOwn)?limit:limit-1;
 return list.length<room?[...list,key]:list;
}
/** Which GBG home the visitor put next to the others, as a pick: with as many rooms as the first of them. */
export function chosenOwn(list,house){
 if(!house||!list.length||list.some(isOwn))return null;
 const rooms=list[0].split(':')[1];
 return rooms?flatKey(house,rooms):house;
}
/** What stands side by side: GBG first, then the others in the order picked. */
export function sideBySide(list,house){
 const own=chosenOwn(list,house);
 return own?[own,...list]:[...list.filter(isOwn),...list.filter(key=>!isOwn(key))];
}
export const canCompare=list=>list.length>1&&list.some(isOwn);

/** The company's developments with a published price for 1, 2 and 3 rooms, the least expensive first: the same rule for all. */
export function flatsOf(projects,developer,houses=2){
 const unit=(project,rooms)=>project.units.find(([count])=>count===rooms);
 return projects.filter(project=>project.developer===developer&&ROOMS.every(rooms=>unit(project,rooms)?.[1]))
  .sort((a,b)=>unit(a,1)[1]-unit(b,1)[1]||(a.id<b.id?-1:1)).slice(0,houses)
  .map(project=>({project,flats:ROOMS.map(rooms=>{const [,price,least,most]=unit(project,rooms);return {key:flatKey(project.id,rooms),project,rooms,price,least,most}})}));
}

/** What a sum buys in one development: the largest flat it covers, by the lowest published price of each size.
 *  `flats` come from flatsOf. When the sum is too small, `short` says how much is missing for the cheapest one. */
export function flatFor(flats,money){
 const sized=flats.filter(({price,least})=>price>0&&least>0);
 const cheapest=sized.reduce((low,flat)=>!low||flat.price<low.price?flat:low,null);
 if(!cheapest)return null;
 const fits=sized.filter(({price})=>price<=money).map(flat=>{
  const perMetre=flat.price/flat.least,area=Math.max(flat.least,Math.min(flat.most??flat.least,money/perMetre));
  return {...flat,perMetre,area,left:Math.max(0,money-area*perMetre)};
 });
 if(!fits.length)return {cheapest,short:cheapest.price-money,best:null};
 return {cheapest,short:0,best:fits.reduce((top,flat)=>flat.area>top.area||(flat.area===top.area&&flat.rooms>top.rooms)?flat:top)};
}
