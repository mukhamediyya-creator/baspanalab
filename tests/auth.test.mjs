import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {accountRoute,cleanEmail,passwordError,cleanProfile} from '../worker/auth.js';

// Minimal D1 look-alike over SQLite, running the real migration.
function makeDb(){
  const sql=new DatabaseSync(':memory:');
  for(const file of ['0002_users.sql','0003_user_names.sql','0004_user_plans.sql','0005_google_sign_in.sql'])for(const s of readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').split('--> statement-breakpoint'))sql.exec(s);
  const prepare=q=>{let args=[];const st={bind(...a){args=a;return st},async first(){return sql.prepare(q).get(...args)??null},async run(){sql.prepare(q).run(...args)}};return st};
  return {sql,prepare,async batch(list){for(const s of list)await s.run()}};
}
const read=async r=>JSON.parse(await r.text());
async function call(db,method,path,{body,cookie,now}={}){
  const req=new Request('https://example.test'+path,{method,headers:{...(cookie?{cookie}:{}),'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
  return accountRoute(req,db,path,method,read,now);
}
const creds={firstName:'Айгерім',lastName:'Серікқызы',email:'Aigerim@Gmail.com',password:'long-password-1',consent:true};
const pair=c=>c.split(';')[0];

test('register, keep session, save profile, log out',async()=>{
  const db=makeDb();
  const reg=await call(db,'POST','/api/auth/register',{body:creds});
  assert.equal(reg.status,201);
  assert.match(reg.cookie,/HttpOnly/);assert.match(reg.cookie,/Secure/);assert.match(reg.cookie,/SameSite=Lax/);
  const cookie=pair(reg.cookie);
  const stored=db.sql.prepare('SELECT * FROM users').get();
  assert.ok(!JSON.stringify(stored).includes(creds.password),'password must not be stored');
  assert.ok(!db.sql.prepare('SELECT token_hash FROM sessions').get().token_hash.includes(cookie.split('=')[1]));
  const saved=await call(db,'PUT','/api/account/profile',{cookie,body:{firstName:'Айгерім',lastName:'Әли',profile:{income:500000,savings:3000000,city:'astana',age:30,marital:'single',iin:'000000000000'}}});
  assert.equal(saved.status,200);
  assert.equal(saved.data.user.lastName,'Әли');
  assert.equal((await call(db,'PUT','/api/account/profile',{cookie,body:{firstName:'',lastName:'Әли',profile:{}}})).data.error,'name');
  assert.equal(saved.data.user.profile.iin,undefined,'unknown fields are dropped');
  assert.equal((await call(db,'GET','/api/account',{cookie})).data.user.profile.income,500000);
  await call(db,'POST','/api/auth/logout',{cookie});
  assert.equal((await call(db,'GET','/api/account',{cookie})).data.user,null);
});

test('login: wrong password, unknown user, case-insensitive name, rate limit',async()=>{
  const db=makeDb();
  await call(db,'POST','/api/auth/register',{body:creds});
  assert.equal((await call(db,'POST','/api/auth/register',{body:{...creds,email:' aigerim@gmail.com '}})).status,409);
  assert.equal((await call(db,'POST','/api/auth/login',{body:{username:'AIGERIM@GMAIL.COM',password:creds.password}})).status,200);
  assert.deepEqual((await call(db,'POST','/api/auth/login',{body:{username:'nobody',password:'whatever-123'}})).data,{error:'credentials'});
  let last;for(let i=0;i<9;i++)last=await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:'wrong-password'},now:1000});
  assert.equal(last.status,429);
  assert.equal((await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:creds.password},now:1000+16*60e3})).status,200);
});

test('consent, expiry and account deletion',async()=>{
  const db=makeDb();
  assert.equal((await call(db,'POST','/api/auth/register',{body:{...creds,consent:false}})).data.error,'consent');
  const cookie=pair((await call(db,'POST','/api/auth/register',{body:creds,now:0})).cookie);
  assert.equal((await call(db,'GET','/api/account',{cookie,now:31*864e5})).data.user,null);
  assert.equal((await call(db,'DELETE','/api/account',{cookie,now:1,body:{password:'nope-nope'}})).status,401);
  assert.equal((await call(db,'DELETE','/api/account',{cookie,now:1,body:{password:creds.password}})).status,200);
  assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM users').get().c,0);
  assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM sessions').get().c,0);
});

test('registration needs first and last name',async()=>{
  const db=makeDb();
  for(const bad of [{firstName:''},{lastName:undefined},{firstName:'<b>'}])assert.equal((await call(db,'POST','/api/auth/register',{body:{...creds,...bad}})).data.error,'name');
});

test('input validation',()=>{
 assert.equal(cleanEmail(' Aigerim.S+home@Mail.KZ '),'aigerim.s+home@mail.kz');
 assert.equal(cleanEmail('әлихан@пошта.қаз'),'әлихан@пошта.қаз');
 for(const bad of ['aigerim','a@b','a b@mail.kz','a@@mail.kz','<a@mail.kz>','a@mail..kz',undefined])assert.equal(cleanEmail(bad),null,String(bad));
 assert.equal(passwordError('long-password-1','a@mail.kz'),null);
 for(const bad of ['short','12345678','Password','aaaaaaaaaa','goodname@mail.kz','GoodName'])assert.equal(passwordError(bad,'goodname@mail.kz'),'password',bad);
 assert.throws(()=>cleanProfile({age:12}),/profile:age/);
});

test('an account made with a nickname can still sign in',async()=>{
 const db=makeDb();
 await call(db,'POST','/api/auth/register',{body:creds});
 db.sql.prepare("UPDATE users SET username='Aigerim_1',username_key='aigerim_1'").run();
 assert.equal((await call(db,'POST','/api/auth/login',{body:{username:'AIGERIM_1',password:creds.password}})).status,200);
});

test('changing the password needs the old one and signs other devices out',async()=>{
 const db=makeDb();
 const first=pair((await call(db,'POST','/api/auth/register',{body:creds})).cookie);
 const other=pair((await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:creds.password}})).cookie);
 const change=body=>call(db,'PUT','/api/account/password',{cookie:first,body});
 assert.equal((await change({password:'wrong-password',newPassword:'another-password-2'})).status,401);
 assert.equal((await change({password:creds.password,newPassword:'12345678'})).data.error,'password');
 const done=await change({password:creds.password,newPassword:'another-password-2'});
 assert.equal(done.status,200);
 for(const cookie of [first,other])assert.equal((await call(db,'GET','/api/account',{cookie})).data.user,null);
 assert.ok((await call(db,'GET','/api/account',{cookie:pair(done.cookie)})).data.user);
 assert.equal((await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:creds.password}})).status,401);
 assert.equal((await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:'another-password-2'}})).status,200);
});

test('guesses from many addresses are stopped per account',async()=>{
 const db=makeDb();
 await call(db,'POST','/api/auth/register',{body:creds});
 const guess=async address=>{
  const req=new Request('https://example.test/api/auth/login',{method:'POST',headers:{'cf-connecting-ip':address,'content-type':'application/json'},body:JSON.stringify({username:creds.email,password:'wrong-password'})});
  return (await accountRoute(req,db,'/api/auth/login','POST',read,1000)).status;
 };
 for(let i=0;i<50;i++)assert.equal(await guess('10.0.0.'+i),401);
 assert.equal(await guess('10.0.1.1'),429);
});

const plan=(id,date='2026-12-01T00:00:00.000Z')=>({id,name:'Жоспар '+id,page:'budget',date,values:{income:500000}});
const post=(db,cookie,add=[],remove=[],owner=cleanEmail(creds.email))=>call(db,'POST','/api/account/plans',{cookie,body:{owner,add,remove}});

test('saved plans follow the account to another device',async()=>{
 const db=makeDb();
 const phone=pair((await call(db,'POST','/api/auth/register',{body:creds})).cookie);
 const laptop=pair((await call(db,'POST','/api/auth/login',{body:{username:creds.email,password:creds.password}})).cookie);
 await post(db,phone,[plan('a','2026-12-01T00:00:00.000Z')]);
 const both=(await post(db,laptop,[plan('b','2026-12-02T00:00:00.000Z')])).data.plans;
 assert.deepEqual(both.map(p=>p.id),['b','a'],'adding on one device keeps what the other added');
 assert.deepEqual((await post(db,phone,[],['a'])).data.plans.map(p=>p.id),['b']);
 assert.equal((await call(db,'GET','/api/account',{cookie:phone})).data.user.plans,undefined,'plans are not part of the profile');
});

test('plans: only the owner can write them, only known fields, limited number',async()=>{
 const db=makeDb();
 const cookie=pair((await call(db,'POST','/api/auth/register',{body:creds})).cookie);
 assert.equal((await post(db,undefined,[plan('a')])).status,401);
 assert.equal((await post(db,cookie,[plan('a')],[],'someone@mail.kz')).status,409);
 const bad=[{...plan('x'),page:'admin'},{...plan('y'),name:''},{...plan('z'),values:{big:'1'.repeat(5000)}},null];
 assert.deepEqual((await post(db,cookie,[...bad,{...plan('ok'),iin:'000000000000'}])).data.plans,[plan('ok')]);
 const many=Array.from({length:60},(_,i)=>plan('n'+i));
 assert.equal((await post(db,cookie,many)).data.plans.length,60);
 assert.equal((await post(db,cookie,[plan('one-more')])).data.plans.length,60);
});

// A stand-in for Google: our own key pair signs the tokens.
const CLIENT='test-client.apps.googleusercontent.com';
const pairOfKeys=await crypto.subtle.generateKey({name:'RSASSA-PKCS1-v1_5',modulusLength:2048,publicExponent:new Uint8Array([1,0,1]),hash:'SHA-256'},true,['sign','verify']);
const jwk={...await crypto.subtle.exportKey('jwk',pairOfKeys.publicKey),kid:'k1'};
const encode=value=>Buffer.from(typeof value==='string'?value:JSON.stringify(value)).toString('base64url');
async function token(claims={},header={}){
 const body=encode({alg:'RS256',kid:'k1',...header})+'.'+encode({iss:'https://accounts.google.com',aud:CLIENT,exp:5000,sub:'g-1',email:'aigerim@gmail.com',email_verified:true,given_name:'Айгерім',family_name:'Серік',...claims});
 return body+'.'+Buffer.from(await crypto.subtle.sign('RSASSA-PKCS1-v1_5',pairOfKeys.privateKey,new TextEncoder().encode(body))).toString('base64url');
}
async function google(db,method,path,body,cookie){
 const req=new Request('https://example.test'+path,{method,headers:{...(cookie?{cookie}:{}),'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
 return accountRoute(req,db,path,method,read,1000,{clientId:CLIENT,keys:async()=>[jwk]});
}
const signInWithGoogle=async(db,claims,extra={consent:true})=>google(db,'POST','/api/auth/google',{credential:await token(claims),...extra});

test('Google sign-in creates an account once and finds it again by Google id',async()=>{
 const db=makeDb();
 assert.equal((await signInWithGoogle(db,{},{})).data.error,'consent');
 const first=await signInWithGoogle(db,{});
 assert.equal(first.status,200);
 assert.deepEqual([first.data.user.username,first.data.user.firstName,first.data.user.hasPassword],['aigerim@gmail.com','Айгерім',false]);
 assert.equal((await signInWithGoogle(db,{email:'renamed@gmail.com'})).data.user.username,'aigerim@gmail.com');
 assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM users').get().c,1);
 assert.equal((await google(db,'POST','/api/auth/login',{username:'aigerim@gmail.com',password:''})).status,401,'there is no password to guess');
});

test('a forged, foreign or expired Google token is refused',async()=>{
 const db=makeDb();
 const good=await token();
 const bad=[await token({aud:'someone-else'}),await token({exp:1}),await token({iss:'https://evil.example'}),await token({email_verified:false}),await token({},{alg:'none'}),await token({},{kid:'other'}),good.slice(0,-6)+'AAAAAA','not.a.token',undefined];
 for(const credential of bad)assert.equal((await google(db,'POST','/api/auth/google',{credential,consent:true})).status,401,String(credential).slice(0,30));
 assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM users').get().c,0);
});

test('Gmail takes over a password account and locks out whoever set the password',async()=>{
 const db=makeDb();
 const earlier=pair((await call(db,'POST','/api/auth/register',{body:{...creds,email:'aigerim@gmail.com'},now:1000})).cookie);
 const linked=await signInWithGoogle(db,{});
 assert.equal(linked.status,200);
 assert.equal((await google(db,'GET','/api/account',undefined,earlier)).data.user,null);
 assert.equal((await call(db,'POST','/api/auth/login',{body:{username:'aigerim@gmail.com',password:creds.password},now:1000})).status,401);
 assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM users').get().c,1);
});

test('an address Google does not run keeps its password account',async()=>{
 const db=makeDb();
 await call(db,'POST','/api/auth/register',{body:{...creds,email:'aigerim@mail.kz'},now:1000});
 assert.equal((await signInWithGoogle(db,{email:'aigerim@mail.kz'})).data.error,'password-account');
 assert.equal((await call(db,'POST','/api/auth/login',{body:{username:'aigerim@mail.kz',password:creds.password},now:1000})).status,200);
});

test('a Google account is deleted only after signing in with the same Google account',async()=>{
 const db=makeDb();
 const cookie=pair((await signInWithGoogle(db,{})).cookie);
 assert.equal((await google(db,'DELETE','/api/account',{password:''},cookie)).status,401);
 assert.equal((await google(db,'DELETE','/api/account',{credential:await token({sub:'g-2'})},cookie)).status,401);
 assert.equal((await google(db,'PUT','/api/account/password',{credential:await token(),newPassword:'long-password-9'},cookie)).status,401);
 assert.equal((await google(db,'DELETE','/api/account',{credential:await token()},cookie)).status,200);
 assert.equal(db.sql.prepare('SELECT COUNT(*) c FROM users').get().c,0);
});
