import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {accountRoute,credentialError,cleanProfile} from '../worker/auth.js';

// Minimal D1 look-alike over SQLite, running the real migration.
function makeDb(){
  const sql=new DatabaseSync(':memory:');
  for(const file of ['0002_users.sql','0003_user_names.sql'])for(const s of readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').split('--> statement-breakpoint'))sql.exec(s);
  const prepare=q=>{let args=[];const st={bind(...a){args=a;return st},async first(){return sql.prepare(q).get(...args)??null},async run(){sql.prepare(q).run(...args)}};return st};
  return {sql,prepare,async batch(list){for(const s of list)await s.run()}};
}
const read=async r=>JSON.parse(await r.text());
async function call(db,method,path,{body,cookie,now}={}){
  const req=new Request('https://example.test'+path,{method,headers:{...(cookie?{cookie}:{}),'content-type':'application/json'},body:body?JSON.stringify(body):undefined});
  return accountRoute(req,db,path,method,read,now);
}
const creds={firstName:'Айгерім',lastName:'Серікқызы',username:'Aigerim_1',password:'long-password-1',consent:true};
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
  assert.equal((await call(db,'POST','/api/auth/register',{body:{...creds,username:'aigerim_1'}})).status,409);
  assert.equal((await call(db,'POST','/api/auth/login',{body:{username:'AIGERIM_1',password:creds.password}})).status,200);
  assert.deepEqual((await call(db,'POST','/api/auth/login',{body:{username:'nobody',password:'whatever-123'}})).data,{error:'credentials'});
  let last;for(let i=0;i<9;i++)last=await call(db,'POST','/api/auth/login',{body:{username:creds.username,password:'wrong-password'},now:1000});
  assert.equal(last.status,429);
  assert.equal((await call(db,'POST','/api/auth/login',{body:{username:creds.username,password:creds.password},now:1000+16*60e3})).status,200);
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
  assert.equal(credentialError('ab','long-password-1'),'username');
  assert.equal(credentialError('<script>','long-password-1'),'username');
  assert.equal(credentialError('Әлихан','long-password-1'),null);
  assert.equal(credentialError('goodname','short'),'password');
  assert.equal(credentialError('goodname1','goodname1'),'password');
  assert.throws(()=>cleanProfile({age:12}),/profile:age/);
});
