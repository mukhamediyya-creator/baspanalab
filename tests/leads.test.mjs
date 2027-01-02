import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {DatabaseSync} from 'node:sqlite';
import {cleanLead,cleanPhone,leadRoute} from '../worker/leads.js';

function makeDb(){
  const sql=new DatabaseSync(':memory:');
  for(const s of readFileSync(new URL('../drizzle/0005_leads.sql',import.meta.url),'utf8').split('--> statement-breakpoint'))sql.exec(s);
  const prepare=q=>{let args=[];const st={bind(...a){args=a;return st},async first(){return sql.prepare(q).get(...args)??null},async all(){return {results:sql.prepare(q).all(...args)}},async run(){sql.prepare(q).run(...args)}};return st};
  return {sql,prepare};
}
const form={kind:'flat',name:'Айгерім',phone:'8 (701) 234-56-78',project:'OZAT',rooms:2,page:'/gbg/ozat',lang:'kk',consent:true};
const call=(db,method,path,b,options={})=>leadRoute(null,db,path,method,async()=>b,{owner:false,limited:async()=>false,client:'c',now:1e12,...options});

test('phone numbers of Kazakhstan are kept in one form, anything else is refused',()=>{
  for(const phone of ['+7 701 234 56 78','87012345678','7012345678','8 (701) 234-56-78'])assert.equal(cleanPhone(phone),'+77012345678',phone);
  for(const phone of ['','123','+1 202 555 0143','+7 495 123 45 67',null,'7'.repeat(50)])assert.equal(cleanPhone(phone),null,String(phone));
});
test('a request needs a name, a phone and consent; unknown fields are dropped',()=>{
  assert.equal(cleanLead({...form,name:' '}),'name');
  assert.equal(cleanLead({...form,name:'купи https://spam.example'}),'name');
  assert.equal(cleanLead({...form,phone:'5'}),'phone');
  assert.equal(cleanLead({...form,consent:'yes'}),'consent');
  assert.equal(cleanLead({...form,kind:'partner'}),'company');
  assert.equal(cleanLead({...form,kind:'other'}),'form');
  const lead=cleanLead({...form,iin:'000000000000',rooms:99,page:'https://evil.example'});
  assert.deepEqual(lead,{kind:'flat',name:'Айгерім',phone:'+77012345678',project:'OZAT',rooms:null,company:'',page:'',lang:'kk'});
});
test('one visitor asking twice is one request; scripts and floods are not stored',async()=>{
  const db=makeDb(),count=()=>db.sql.prepare('SELECT COUNT(*) c FROM leads').get().c;
  assert.equal((await call(db,'POST','/api/leads',form)).status,201);
  assert.equal((await call(db,'POST','/api/leads',{...form,rooms:3})).status,201);
  assert.equal(count(),1);assert.equal(db.sql.prepare('SELECT rooms FROM leads').get().rooms,3);
  assert.equal((await call(db,'POST','/api/leads',{...form,phone:'87770000000',website:'x'})).status,201);
  assert.equal((await call(db,'POST','/api/leads',{...form,phone:'87770000000'},{limited:async()=>true})).status,429);
  assert.equal(count(),1);
});
test('only the owner reads, changes and deletes requests; a year later they are gone',async()=>{
  const db=makeDb();await call(db,'POST','/api/leads',form);
  assert.equal(await call(db,'GET','/api/admin/leads'),null);
  assert.equal(await call(db,'DELETE','/api/admin/leads/1'),null);
  const owner={owner:true};
  assert.equal((await call(db,'GET','/api/admin/leads',null,owner)).data.leads[0].phone,'+77012345678');
  assert.equal((await call(db,'PUT','/api/admin/leads/1',{status:'sold'},owner)).status,400);
  assert.equal((await call(db,'PUT','/api/admin/leads/1',{status:'passed',comment:'GBG'},owner)).status,200);
  assert.equal(db.sql.prepare('SELECT status FROM leads').get().status,'passed');
  assert.equal((await call(db,'PUT','/api/admin/leads/9',{status:'deal'},owner)).status,404);
  assert.equal((await call(db,'GET','/api/admin/leads',null,{owner:true,now:1e12+366*864e5})).data.leads.length,0);
});
