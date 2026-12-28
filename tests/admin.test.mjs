import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {fileURLToPath} from 'node:url';
import {DatabaseSync} from 'node:sqlite';

// The Worker only exists as one built file, so it is built before it is asked anything.
execFileSync(process.execPath,['build.mjs'],{cwd:fileURLToPath(new URL('..',import.meta.url))});
const {default:worker}=await import('../dist/server/index.js');

function accounts(){
 const sql=new DatabaseSync(':memory:');
 for(const file of ['0002_users.sql','0003_user_names.sql'])for(const s of readFileSync(new URL('../drizzle/'+file,import.meta.url),'utf8').split('--> statement-breakpoint'))sql.exec(s);
 return sql;
}
// Just enough of D1 for the two routes.
const lookalike=sql=>({prepare:q=>{let args=[];const st={bind(...a){args=a;return st},async first(){return sql.prepare(q).get(...args)??null},async all(){return {results:sql.prepare(q).all(...args)}}};return st}});

test('the owner sees how many accounts there are, and nobody else does',async()=>{
 const sql=accounts();
 const add=(name,at)=>sql.prepare("INSERT INTO users(username,username_key,salt,pass_hash,iterations,created_at) VALUES(?,?,'s','h',1,?)").run(name,name,at);
 const day=864e5;
 add('old',Date.now()-30*day);add('recent',Date.now()-3*day);add('now',Date.now());
 const DB=lookalike(sql);
 const env={DB,ADMIN_TOKEN:'k'.repeat(16)};
 const ask=headers=>worker.fetch(new Request('https://example.test/api/admin/stats',{headers}),env);
 assert.equal((await ask({})).status,401);
 assert.equal((await ask({'x-admin-token':'x'.repeat(16)})).status,401);
 const answer=await ask({'x-admin-token':env.ADMIN_TOKEN});
 assert.deepEqual(await answer.json(),{total:3,today:1,week:2});
});

test('the list of accounts needs the owner key and carries no secrets',async()=>{
 const sql=accounts();
 sql.prepare("INSERT INTO users(username,username_key,salt,pass_hash,iterations,created_at,first_name,last_name,profile) VALUES('a@example.test','a@example.test','SALT','HASH',1,100,'Айгерім','Серік','{\"income\":500000}')").run();
 const env={DB:lookalike(sql),ADMIN_TOKEN:'k'.repeat(16),OWNER_EMAIL:'owner@example.test'};
 const ask=headers=>worker.fetch(new Request('https://example.test/api/admin/users',{headers}),env);
 assert.equal((await ask({})).status,401);
 assert.equal((await ask({'oai-authenticated-user-id':'1','oai-authenticated-user-email':'owner@example.test'})).status,401,'a claimed identity is not enough');
 const text=await (await ask({'x-admin-token':env.ADMIN_TOKEN})).text();
 assert.deepEqual(JSON.parse(text),{users:[{firstName:'Айгерім',lastName:'Серік',login:'a@example.test',createdAt:100}]});
 assert.ok(!/HASH|SALT|500000/.test(text));
});
