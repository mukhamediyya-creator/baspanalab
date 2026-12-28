import {verifyGoogleToken} from './google.js';
// Visitor accounts: first name, last name, e-mail and password, or Google. No IIN or phone is collected.
// The e-mail is the login name and is kept in users.username; accounts made before that keep their nickname.
// Nobody is sent a message, so an address is not proven to belong to the visitor and a password cannot be reset.
// Passwords are stored only as PBKDF2 hashes; session cookies only as SHA-256 hashes.
const SESSION_DAYS=30;
const PBKDF2_ITERATIONS=100000; // highest value Cloudflare Workers accepts
const enc=new TextEncoder();
const hex=buf=>[...new Uint8Array(buf)].map(b=>b.toString(16).padStart(2,'0')).join('');
const randomHex=n=>hex(crypto.getRandomValues(new Uint8Array(n)));
const sha256=async text=>hex(await crypto.subtle.digest('SHA-256',enc.encode(text)));
async function passwordHash(password,salt,iterations){
 const key=await crypto.subtle.importKey('raw',enc.encode(password.normalize('NFKC')),'PBKDF2',false,['deriveBits']);
 return hex(await crypto.subtle.deriveBits({name:'PBKDF2',hash:'SHA-256',salt:enc.encode(salt),iterations},key,256));
}
function sameText(a,b){if(a.length!==b.length)return false;let d=0;for(let i=0;i<a.length;i++)d|=a.charCodeAt(i)^b.charCodeAt(i);return d===0}
const usernameKey=name=>name.normalize('NFKC').toLowerCase();
export function cleanEmail(value){
 if(typeof value!=='string')return null;
 const email=usernameKey(value.trim());
 return email.length<=254&&/^[^\s@<>()",;:\\]{1,64}@(?:[\p{L}\p{N}](?:[\p{L}\p{N}-]{0,61}[\p{L}\p{N}])?\.)+\p{L}{2,63}$/u.test(email)?email:null;
}
// The first guesses anyone would try.
const COMMON_PASSWORDS=new Set(['12345678','123456789','1234567890','87654321','password','password1','passw0rd','qwerty123','qwertyuiop','1q2w3e4r','1qaz2wsx','11223344','iloveyou','qazaqstan','kazakhstan','baspana123','baspanalab']);
export function passwordError(password,login){
 if(typeof password!=='string'||password.length<8||password.length>128)return 'password';
 const key=usernameKey(password),name=usernameKey(login);
 return key===name||key===name.split('@')[0]||COMMON_PASSWORDS.has(key)||/^(.)\1+$/u.test(key)?'password':null;
}
// First and last name: letters, with spaces, hyphens or apostrophes inside.
export function cleanName(value){
 if(typeof value!=='string')return null;
 const name=value.normalize('NFKC').trim().replace(/\s+/g,' ');
 return /^\p{L}[\p{L}\p{M} '’-]{0,39}$/u.test(name)?name:null;
}
export function cleanProfile(value){
 const p=value&&typeof value==='object'&&!Array.isArray(value)?value:{},out={};
 const num=(k,lo,hi,int)=>{const v=p[k];if(v===null||v===undefined||v==='')return;if(typeof v!=='number'||!Number.isFinite(v)||v<lo||v>hi||(int&&!Number.isInteger(v)))throw Error('profile:'+k);out[k]=v};
 num('income',1,1e9);num('savings',0,1e11);num('age',18,100,true);
 if(p.city){if(typeof p.city!=='string'||!/^[a-z-]{2,30}$/.test(p.city))throw Error('profile:city');out.city=p.city}
 if(p.marital){if(!['single','married','singleParent'].includes(p.marital))throw Error('profile:marital');out.marital=p.marital}
 return out;
}
// Saved calculator plans. The browser is not trusted: only the known fields of a plan are kept.
const PLAN_PAGES=['mortgage','budget','rent','savings','matcher'];
// Twice what the browser lets a visitor save, so that joining two full lists loses nothing.
const PLAN_STORE_LIMIT=60;
const plain=v=>!!v&&typeof v==='object'&&!Array.isArray(v);
export function cleanPlan(p){
 if(!plain(p)||typeof p.id!=='string'||!p.id||p.id.length>100||typeof p.name!=='string'||!p.name||p.name.length>80||!PLAN_PAGES.includes(p.page))return null;
 if(typeof p.date!=='string'||p.date.length>40||Number.isNaN(Date.parse(p.date))||!plain(p.values))return null;
 const out={id:p.id,name:p.name,page:p.page,date:p.date,values:p.values};
 if(plain(p.mortgage))out.mortgage=p.mortgage;
 if(typeof p.rulesVersion==='string'&&p.rulesVersion.length<=40)out.rulesVersion=p.rulesVersion;
 return JSON.stringify(out).length<=4000?out:null;
}
export function mergePlans(stored,add,remove){
 const gone=new Set(remove),fresh=new Map(add.map(p=>[p.id,p]));
 const list=stored.filter(p=>!gone.has(p.id)&&!fresh.has(p.id));
 for(const p of fresh.values())if(!gone.has(p.id)&&list.length<PLAN_STORE_LIMIT)list.push(p);
 return list.sort((a,b)=>b.date.localeCompare(a.date));
}
function cookieValue(req){const m=(req.headers.get('cookie')||'').match(/(?:^|;\s*)bl_session=([0-9a-f]{64})(?:;|$)/);return m?m[1]:null}
function cookie(req,value,maxAge){return `bl_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`+(new URL(req.url).protocol==='https:'?'; Secure':'')}
// Fixed-window limiter. The client address is stored only as a hash.
async function limited(db,key,limit,windowMs,now){
 const row=await db.prepare('INSERT INTO auth_attempts(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING count').bind(key,now+windowMs,now,now,now+windowMs).first();
 return row.count>limit;
}
const publicUser=row=>({username:row.username,hasPassword:!!row.pass_hash,firstName:row.first_name||'',lastName:row.last_name||'',createdAt:row.created_at,profile:JSON.parse(row.profile||'{}')});
async function currentUser(req,db,now){
 const token=cookieValue(req);if(!token)return null;
 return db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await sha256(token),now).first();
}
const matches=async(password,user)=>!!user.pass_hash&&typeof password==='string'&&password.length<=128&&sameText(await passwordHash(password,user.salt,user.iterations),user.pass_hash);
async function startSession(req,db,userId,now){
 const token=randomHex(32);
 await db.batch([
  db.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(now),
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha256(token),userId,now+SESSION_DAYS*864e5)
 ]);
 return cookie(req,token,SESSION_DAYS*86400);
}
// Returns {status,data,cookie?}, or null when the path is not an account route.
export async function accountRoute(req,db,path,method,readBody,now=Date.now(),google={}){
 const route=method+' '+path;
 if(!['GET /api/account','POST /api/auth/register','POST /api/auth/login','POST /api/auth/google','POST /api/auth/logout','PUT /api/account/profile','PUT /api/account/password','POST /api/account/plans','DELETE /api/account'].includes(route))return null;
 if(!db)return {status:503,data:{error:'unavailable'}};
 const address=req.headers.get('cf-connecting-ip')||'local';
 if(route==='GET /api/account'){const user=await currentUser(req,db,now);return {status:200,data:{user:user?publicUser(user):null,googleClientId:google.clientId||null}}}
 if(route==='POST /api/auth/register'){
  const b=await readBody(req,4096),email=cleanEmail(b?.email);
  if(!email)return {status:400,data:{error:'email'}};
  const error=passwordError(b.password,email);
  if(error)return {status:400,data:{error}};
  const first=cleanName(b.firstName),last=cleanName(b.lastName);
  if(!first||!last)return {status:400,data:{error:'name'}};
  if(b.consent!==true)return {status:400,data:{error:'consent'}};
  if(await limited(db,await sha256('register|'+address),10,36e5,now))return {status:429,data:{error:'limit'}};
  if(await db.prepare('SELECT id FROM users WHERE username_key=?').bind(email).first())return {status:409,data:{error:'taken'}};
  const salt=randomHex(16),hash=await passwordHash(b.password,salt,PBKDF2_ITERATIONS);
  const row=await db.prepare('INSERT INTO users(username,username_key,salt,pass_hash,iterations,created_at,first_name,last_name) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(username_key) DO NOTHING RETURNING *').bind(email,email,salt,hash,PBKDF2_ITERATIONS,now,first,last).first();
  if(!row)return {status:409,data:{error:'taken'}};
  return {status:201,data:{user:publicUser(row)},cookie:await startSession(req,db,row.id,now)};
 }
 if(route==='POST /api/auth/login'){
  const b=await readBody(req,4096);
  if(typeof b?.username!=='string'||typeof b?.password!=='string'||b.password.length>128||b.username.length>254)return {status:401,data:{error:'credentials'}};
  const key=usernameKey(b.username.trim());
  const attempt=await sha256('login|'+address+'|'+key);
  // The last limit holds however many addresses the guesses against one account come from.
  if(await limited(db,attempt,8,9e5,now)||await limited(db,await sha256('login|'+address),40,9e5,now)||await limited(db,await sha256('account|'+key),50,36e5,now))return {status:429,data:{error:'limit'}};
  const row=await db.prepare('SELECT * FROM users WHERE username_key=?').bind(key).first();
  // Hash even for unknown names so response time does not reveal which names exist.
  const hash=await passwordHash(b.password,row?.salt||'missing-user',row?.iterations||PBKDF2_ITERATIONS);
  if(!row||!sameText(hash,row.pass_hash))return {status:401,data:{error:'credentials'}};
  await db.prepare('DELETE FROM auth_attempts WHERE key=?').bind(attempt).run();
  return {status:200,data:{user:publicUser(row)},cookie:await startSession(req,db,row.id,now)};
 }
 if(route==='POST /api/auth/google'){
  if(!google.clientId)return {status:503,data:{error:'unavailable'}};
  const b=await readBody(req,8192);
  if(await limited(db,await sha256('google|'+address),30,9e5,now))return {status:429,data:{error:'limit'}};
  const claims=await verifyGoogleToken(b?.credential,google.clientId,now,google.keys);
  const email=claims&&cleanEmail(claims.email);
  if(!email)return {status:401,data:{error:'google'}};
  let row=await db.prepare('SELECT * FROM users WHERE google_sub=?').bind(claims.sub).first();
  const existing=row?null:await db.prepare('SELECT * FROM users WHERE username_key=?').bind(email).first();
  if(existing){
   // Google can speak for an address only when it runs the mailbox: Gmail or a Workspace domain.
   if(existing.google_sub||!(email.endsWith('@gmail.com')||claims.hd))return {status:409,data:{error:'password-account'}};
   // Whoever set the password never proved the address was theirs, so it goes, with every session.
   await db.batch([db.prepare("UPDATE users SET google_sub=?,pass_hash='',salt='',iterations=0 WHERE id=?").bind(claims.sub,existing.id),db.prepare('DELETE FROM sessions WHERE user_id=?').bind(existing.id)]);
   row={...existing,google_sub:claims.sub,pass_hash:''};
  }
  if(!row){
   if(b.consent!==true)return {status:400,data:{error:'consent'}};
   if(await limited(db,await sha256('register|'+address),10,36e5,now))return {status:429,data:{error:'limit'}};
   row=await db.prepare("INSERT INTO users(username,username_key,salt,pass_hash,iterations,created_at,first_name,last_name,google_sub) VALUES(?,?,'','',0,?,?,?,?) ON CONFLICT(username_key) DO NOTHING RETURNING *").bind(email,email,now,cleanName(claims.given_name)||'',cleanName(claims.family_name)||'',claims.sub).first();
   if(!row)return {status:409,data:{error:'taken'}};
  }
  return {status:200,data:{user:publicUser(row)},cookie:await startSession(req,db,row.id,now)};
 }
 if(route==='POST /api/auth/logout'){
  const token=cookieValue(req);if(token)await db.prepare('DELETE FROM sessions WHERE token_hash=?').bind(await sha256(token)).run();
  return {status:200,data:{user:null},cookie:cookie(req,'',0)};
 }
 const user=await currentUser(req,db,now);
 if(!user)return {status:401,data:{error:'session'}};
 if(route==='PUT /api/account/profile'){
  const b=await readBody(req,4096),first=cleanName(b?.firstName),last=cleanName(b?.lastName);
  if(!first||!last)return {status:400,data:{error:'name'}};
  let profile;try{profile=cleanProfile(b.profile)}catch(e){if(!e.message.startsWith('profile:'))throw e;return {status:400,data:{error:e.message}}}
  const stored=JSON.stringify(profile);
  await db.prepare('UPDATE users SET profile=?,first_name=?,last_name=? WHERE id=?').bind(stored,first,last,user.id).run();
  return {status:200,data:{user:publicUser({...user,profile:stored,first_name:first,last_name:last})}};
 }
 if(route==='POST /api/account/plans'){
  const b=await readBody(req,262144);
  // A browser still holding someone else's list must not write it into this account.
  if(b?.owner!==user.username)return {status:409,data:{error:'session'}};
  if(!Array.isArray(b.add)||!Array.isArray(b.remove)||b.add.length>PLAN_STORE_LIMIT||b.remove.length>500)return {status:400,data:{error:'plans'}};
  const add=b.add.map(cleanPlan).filter(Boolean),remove=b.remove.filter(id=>typeof id==='string');
  // Written only if the list is still the one that was read, so two devices saving at once both keep their plans.
  for(let attempt=0,current=user.plans;attempt<3;attempt++){
   const list=mergePlans(JSON.parse(current||'[]'),add,remove),next=JSON.stringify(list);
   if(next===current||await db.prepare('UPDATE users SET plans=? WHERE id=? AND plans=? RETURNING id').bind(next,user.id,current).first())return {status:200,data:{plans:list}};
   current=(await db.prepare('SELECT plans FROM users WHERE id=?').bind(user.id).first())?.plans;
  }
  return {status:409,data:{error:'busy'}};
 }
 const b=await readBody(req,8192);
 if(await limited(db,await sha256('confirm|'+user.id),8,9e5,now))return {status:429,data:{error:'limit'}};
 // An account without a password confirms deletion with a fresh Google sign-in instead.
 const confirmed=user.pass_hash?await matches(b?.password,user):route==='DELETE /api/account'&&(await verifyGoogleToken(b?.credential,google.clientId,now,google.keys))?.sub===user.google_sub;
 if(!confirmed)return {status:401,data:{error:'credentials'}};
 if(route==='PUT /api/account/password'){
  const error=passwordError(b.newPassword,user.username);
  if(error)return {status:400,data:{error}};
  const salt=randomHex(16),hash=await passwordHash(b.newPassword,salt,PBKDF2_ITERATIONS);
  // Every other device is signed out: the old password may be known to someone else.
  await db.batch([db.prepare('UPDATE users SET salt=?,pass_hash=?,iterations=? WHERE id=?').bind(salt,hash,PBKDF2_ITERATIONS,user.id),db.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id)]);
  return {status:200,data:{user:publicUser(user)},cookie:await startSession(req,db,user.id,now)};
 }
 await db.batch([db.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id),db.prepare('DELETE FROM users WHERE id=?').bind(user.id)]);
 return {status:200,data:{user:null},cookie:cookie(req,'',0)};
}
