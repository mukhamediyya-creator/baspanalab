import test from 'node:test';
import assert from 'node:assert/strict';
import {emptySync,queueChanges,changeOwner,settle} from '../web/src/core/plan-sync.js';

const plan=(id,date='2026-12-01')=>({id,date});
const ids=list=>list.map(p=>p.id);

test('signing in takes the local plans along; signing out removes them from the browser',()=>{
 const local=[plan('a')];
 const inside=changeOwner(emptySync(),local,'a@mail.kz');
 assert.deepEqual(inside.sync,{owner:'a@mail.kz',add:['a'],remove:[]});
 assert.deepEqual(changeOwner(inside.sync,inside.list,null),{sync:emptySync(),list:[]});
 assert.deepEqual(changeOwner(inside.sync,inside.list,'b@mail.kz').list,[],'the next person does not get them');
});

test('changes are queued only for a signed-in visitor, and a later change wins',()=>{
 assert.deepEqual(queueChanges(emptySync(),[],[plan('a')]),emptySync());
 let sync=queueChanges(emptySync('me'),[plan('a')],[]);
 assert.deepEqual(sync.remove,['a']);
 sync=queueChanges(sync,[],[plan('a')]);
 assert.deepEqual(sync,{owner:'me',add:['a'],remove:[]},'undo cancels the removal');
});

test('what changed while a request was on its way is not lost',()=>{
 // Sent: add a. Meanwhile b was saved and c, which the server has, was deleted.
 const sync={owner:'me',add:['a','b'],remove:['c']};
 const out=settle(sync,[plan('b','2026-12-03'),plan('a','2026-12-02')],[],[plan('a','2026-12-02'),plan('c'),plan('d','2026-12-04')]);
 assert.deepEqual(out.sync,{owner:'me',add:['b'],remove:['c']});
 assert.deepEqual(ids(out.list),['d','b','a']);
});
