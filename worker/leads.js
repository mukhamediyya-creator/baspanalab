// Requests visitors leave about a flat, and developers about joining the site.
// Only the owner reads them. Nothing is stored without consent, and nothing for longer than a year.
export const LEAD_STATUSES=['new','called','passed','deal','closed'];
const LEAD_YEAR=365*864e5,LEAD_DAY=864e5;
/** +7 7XX XXX XX XX in whatever way it was typed, or null. */
export function cleanPhone(value){
 if(typeof value!=='string'||value.length>40)return null;
 let digits=value.replace(/\D/g,'');
 if(digits.length===11&&(digits[0]==='8'||digits[0]==='7'))digits=digits.slice(1);
 return /^7\d{9}$/.test(digits)?'+7'+digits:null;
}
const line=(value,limit)=>typeof value==='string'?value.normalize('NFKC').replace(/[\p{Cc}\s]+/gu,' ').trim().slice(0,limit):'';
/** The browser is not trusted: known fields only, each checked. Returns the lead, or the name of the wrong field. */
export function cleanLead(b){
 if(!b||typeof b!=='object'||Array.isArray(b))return 'form';
 const kind=['flat','match','partner'].includes(b.kind)?b.kind:null;if(!kind)return 'form';
 const name=line(b.name,60);if(name.length<2||!/\p{L}/u.test(name)||/https?:|www\.|[<>@]/i.test(name))return 'name';
 const phone=cleanPhone(b.phone);if(!phone)return 'phone';
 const company=line(b.company,80);if(kind==='partner'&&company.length<2)return 'company';
 if(b.consent!==true)return 'consent';
 const rooms=Number.isInteger(b.rooms)&&b.rooms>=1&&b.rooms<=6?b.rooms:null;
 const page=typeof b.page==='string'&&/^\/[\w\-/]{0,120}$/.test(b.page)?b.page:'';
 return {kind,name,phone,project:line(b.project,80),rooms,company,page,lang:['kk','ru','en'].includes(b.lang)?b.lang:'kk'};
}
const forget=(db,now)=>db.prepare('DELETE FROM leads WHERE updated_at<?').bind(now-LEAD_YEAR).run();
/** `limited` and `client` come from the caller: the limiter shared with sign-in, and a hash of the visitor's address. */
export async function leadRoute(req,db,path,method,body,{owner,limited,client,now=Date.now()}){
 if(path==='/api/leads'&&method==='POST'){
  const b=await body(req,4096);
  // A field people never see: whoever fills it in is a script. It is told nothing.
  if(b&&typeof b==='object'&&b.website)return {status:201,data:{ok:true}};
  const lead=cleanLead(b);if(typeof lead==='string')return {status:400,data:{error:lead}};
  // Phones on one mobile network often share an address, so the limit stops scripts, not neighbours.
  if(await limited(db,'lead:'+client,20,3600e3,now))return {status:429,data:{error:'limit'}};
  await forget(db,now);
  // Pressing the button twice, or coming back the same day, is one request.
  const same=await db.prepare('SELECT id FROM leads WHERE phone=? AND kind=? AND project=? AND created_at>?').bind(lead.phone,lead.kind,lead.project,now-LEAD_DAY).first();
  if(same)await db.prepare('UPDATE leads SET name=?,rooms=?,company=?,updated_at=? WHERE id=?').bind(lead.name,lead.rooms,lead.company,now,same.id).run();
  else await db.prepare('INSERT INTO leads(kind,name,phone,project,rooms,company,page,lang,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?)').bind(lead.kind,lead.name,lead.phone,lead.project,lead.rooms,lead.company,lead.page,lead.lang,now,now).run();
  return {status:201,data:{ok:true}};
 }
 if(!path.startsWith('/api/admin/leads')||!owner)return null;
 if(path==='/api/admin/leads'&&method==='GET'){
  await forget(db,now);
  return {status:200,data:{leads:(await db.prepare('SELECT * FROM leads ORDER BY created_at DESC,id DESC LIMIT 2000').all()).results}};
 }
 const match=path.match(/^\/api\/admin\/leads\/([1-9]\d{0,14})$/);
 if(!match||!['PUT','DELETE'].includes(method))return null;
 const id=Number(match[1]);
 if(!await db.prepare('SELECT id FROM leads WHERE id=?').bind(id).first())return {status:404,data:{error:'Заявка не найдена.'}};
 if(method==='DELETE')await db.prepare('DELETE FROM leads WHERE id=?').bind(id).run();
 else{
  const b=await body(req);if(!LEAD_STATUSES.includes(b?.status))return {status:400,data:{error:'Выберите статус заявки.'}};
  await db.prepare('UPDATE leads SET status=?,comment=?,updated_at=? WHERE id=?').bind(b.status,line(b.comment,500),now,id).run();
 }
 return {status:200,data:{ok:true}};
}
