// Addresses of developments and developers, and the rule for "similar nearby". Shared by the app and the Worker build.
const LETTERS={а:'a',ә:'a',б:'b',в:'v',г:'g',ғ:'g',д:'d',е:'e',ё:'e',ж:'zh',з:'z',и:'i',й:'i',к:'k',қ:'q',л:'l',м:'m',н:'n',ң:'n',о:'o',ө:'o',п:'p',р:'r',с:'s',т:'t',у:'u',ұ:'u',ү:'u',ф:'f',х:'h',һ:'h',ц:'ts',ч:'ch',ш:'sh',щ:'sh',ъ:'',ы:'y',і:'i',ь:'',э:'e',ю:'yu',я:'ya',ı:'i',ə:'a'};
export const slugify=text=>[...String(text).toLowerCase().normalize('NFC')].map(c=>LETTERS[c]??c).join('').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'')||'zhk';

/** Companies and developments that already have a fuller page of their own. */
const COMPANY_PAGES={'GBG · Grand Building Group':'/gbg',NAK:'/nak'};
const OWN_PAGES={'korter-4355':'/gbg/kokjiek','gbg-ozat':'/gbg/ozat'};
export const developerPage=name=>COMPANY_PAGES[name]??'/developers/'+slugify(name);

/** Slug for every development. Two with the same name are told apart by the company; the order of the file does not matter. */
export function projectSlugs(projects){
 const taken=new Map(),slugs=new Map();
 for(const project of [...projects].sort((a,b)=>a.id<b.id?-1:1)){
  const base=slugify(project.name);
  let slug=base;
  if(taken.has(slug))slug=base+'-'+slugify(project.developer);
  for(let n=2;taken.has(slug);n++)slug=base+'-'+n;
  taken.set(slug,project.id);slugs.set(project.id,slug);
 }
 return slugs;
}
export const projectPage=(project,slugs)=>OWN_PAGES[project.id]??'/zhk/'+slugs.get(project.id);
/** The same address for a project of hub.json, which already carries its slug. */
export const pageOf=project=>OWN_PAGES[project.id]??'/zhk/'+project.slug;
export const hasOwnPage=project=>project.id in OWN_PAGES;

export function kilometres([lat,lon],[lat2,lon2]){
 const r=Math.PI/180,h=Math.sin((lat2-lat)*r/2)**2+Math.cos(lat*r)*Math.cos(lat2*r)*Math.sin((lon2-lon)*r/2)**2;
 return 12742*Math.asin(Math.sqrt(h));
}
const CLASSES=['economy','comfort','business','premium'];
const REACH=6;
/** The same rule for every company: the nearest within 6 km, a step of housing class counting as 1.5 km. */
export function similarTo(project,projects,count=4){
 if(!project.coordinates)return [];
 const rank=CLASSES.indexOf(project.housingClass);
 return projects.filter(other=>other.id!==project.id&&other.coordinates).map(other=>{
  const km=kilometres(project.coordinates,other.coordinates),theirs=CLASSES.indexOf(other.housingClass);
  return {project:other,km,score:km+(rank<0||theirs<0?.75:Math.abs(rank-theirs)*1.5)};
 }).filter(({km})=>km<=REACH).sort((a,b)=>a.score-b.score).slice(0,count);
}
/** The company this site works with: pinned first in every list, with PartnerNote saying why. */
export const PROMOTED='GBG · Grand Building Group';
export const isPromoted=project=>project.developer===PROMOTED;
/** GBG first, everything else in the order it came. */
export const promotedFirst=projects=>[...projects.filter(isPromoted),...projects.filter(project=>!isPromoted(project))];
export function promotedNear(project,projects){
 if(!project.coordinates||isPromoted(project))return null;
 return projects.filter(other=>isPromoted(other)&&other.coordinates).map(other=>({project:other,km:kilometres(project.coordinates,other.coordinates)})).sort((a,b)=>a.km-b.km)[0]??null;
}
