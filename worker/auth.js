// Visitor accounts: first name, last name, nickname and password. No IIN, phone or e-mail is collected.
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
export function credentialError(username,password){
 if(typeof username!=='string'||!/^[\p{L}\p{N}_.-]{3,24}$/u.test(username.normalize('NFKC')))return 'username';
 if(typeof password!=='string'||password.length<8||password.length>128||usernameKey(password)===usernameKey(username))return 'password';
 return null;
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
function cookieValue(req){const m=(req.headers.get('cookie')||'').match(/(?:^|;\s*)bl_session=([0-9a-f]{64})(?:;|$)/);return m?m[1]:null}
function cookie(req,value,maxAge){return `bl_session=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}`+(new URL(req.url).protocol==='https:'?'; Secure':'')}
// Fixed-window limiter. The client address is stored only as a hash.
async function limited(db,key,limit,windowMs,now){
 const row=await db.prepare('INSERT INTO auth_attempts(key,count,reset_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=CASE WHEN reset_at<=? THEN 1 ELSE count+1 END,reset_at=CASE WHEN reset_at<=? THEN ? ELSE reset_at END RETURNING count').bind(key,now+windowMs,now,now,now+windowMs).first();
 return row.count>limit;
}
const publicUser=row=>({username:row.username,firstName:row.first_name||'',lastName:row.last_name||'',createdAt:row.created_at,profile:JSON.parse(row.profile||'{}')});
async function currentUser(req,db,now){
 const token=cookieValue(req);if(!token)return null;
 return db.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.user_id WHERE s.token_hash=? AND s.expires_at>?').bind(await sha256(token),now).first();
}
async function startSession(req,db,userId,now){
 const token=randomHex(32);
 await db.batch([
  db.prepare('DELETE FROM sessions WHERE expires_at<=?').bind(now),
  db.prepare('INSERT INTO sessions(token_hash,user_id,expires_at) VALUES(?,?,?)').bind(await sha256(token),userId,now+SESSION_DAYS*864e5)
 ]);
 return cookie(req,token,SESSION_DAYS*86400);
}
// Returns {status,data,cookie?}, or null when the path is not an account route.
export async function accountRoute(req,db,path,method,readBody,now=Date.now()){
 const route=method+' '+path;
 if(!['GET /api/account','POST /api/auth/register','POST /api/auth/login','POST /api/auth/logout','PUT /api/account/profile','DELETE /api/account'].includes(route))return null;
 if(!db)return {status:503,data:{error:'unavailable'}};
 const address=req.headers.get('cf-connecting-ip')||'local';
 if(route==='GET /api/account'){const user=await currentUser(req,db,now);return {status:200,data:{user:user?publicUser(user):null}}}
 if(route==='POST /api/auth/register'){
  const b=await readBody(req,4096),error=credentialError(b?.username,b?.password);
  if(error)return {status:400,data:{error}};
  const first=cleanName(b.firstName),last=cleanName(b.lastName);
  if(!first||!last)return {status:400,data:{error:'name'}};
  if(b.consent!==true)return {status:400,data:{error:'consent'}};
  const name=b.username.normalize('NFKC'),key=usernameKey(name);
  if(await limited(db,await sha256('register|'+address),10,36e5,now))return {status:429,data:{error:'limit'}};
  if(await db.prepare('SELECT id FROM users WHERE username_key=?').bind(key).first())return {status:409,data:{error:'taken'}};
  const salt=randomHex(16),hash=await passwordHash(b.password,salt,PBKDF2_ITERATIONS);
  const row=await db.prepare('INSERT INTO users(username,username_key,salt,pass_hash,iterations,created_at,first_name,last_name) VALUES(?,?,?,?,?,?,?,?) ON CONFLICT(username_key) DO NOTHING RETURNING *').bind(name,key,salt,hash,PBKDF2_ITERATIONS,now,first,last).first();
  if(!row)return {status:409,data:{error:'taken'}};
  return {status:201,data:{user:publicUser(row)},cookie:await startSession(req,db,row.id,now)};
 }
 if(route==='POST /api/auth/login'){
  const b=await readBody(req,4096);
  if(typeof b?.username!=='string'||typeof b?.password!=='string'||b.password.length>128||b.username.length>48)return {status:401,data:{error:'credentials'}};
  const key=usernameKey(b.username);
  const attempt=await sha256('login|'+address+'|'+key);
  if(await limited(db,attempt,8,9e5,now)||await limited(db,await sha256('login|'+address),40,9e5,now))return {status:429,data:{error:'limit'}};
  const row=await db.prepare('SELECT * FROM users WHERE username_key=?').bind(key).first();
  // Hash even for unknown names so response time does not reveal which names exist.
  const hash=await passwordHash(b.password,row?.salt||'missing-user',row?.iterations||PBKDF2_ITERATIONS);
  if(!row||!sameText(hash,row.pass_hash))return {status:401,data:{error:'credentials'}};
  await db.prepare('DELETE FROM auth_attempts WHERE key=?').bind(attempt).run();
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
 const b=await readBody(req,4096);
 if(await limited(db,await sha256('delete|'+user.id),8,9e5,now))return {status:429,data:{error:'limit'}};
 if(typeof b?.password!=='string'||b.password.length>128||!sameText(await passwordHash(b.password,user.salt,user.iterations),user.pass_hash))return {status:401,data:{error:'credentials'}};
 await db.batch([db.prepare('DELETE FROM sessions WHERE user_id=?').bind(user.id),db.prepare('DELETE FROM users WHERE id=?').bind(user.id)]);
 return {status:200,data:{user:null},cookie:cookie(req,'',0)};
}
