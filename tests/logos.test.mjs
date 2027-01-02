import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,readFileSync} from 'node:fs';
import {logoFiles,companyMark,initials,bankNameById} from '../web/src/core/companies.js';
import {banks} from '../web/src/core/banks.js';

test('every listed logo exists and carries no script',()=>{
  for(const f of logoFiles()){const u=new URL('../web/public/logos/'+f,import.meta.url);assert.ok(existsSync(u),f);if(f.endsWith('.svg'))assert.ok(!/<script|\son\w+=|javascript:|<foreignObject/i.test(readFileSync(u,'utf8')),f)}
});
test('every bank in the rules and in the calculator has its logo',()=>{
  const rules=JSON.parse(readFileSync(new URL('../web/public/mortgage-rules.json',import.meta.url),'utf8'));
  for(const p of rules.programs)assert.ok(companyMark(p.bank),p.bank);
  for(const b of banks)assert.ok(companyMark(bankNameById(b.id)),b.id);
});
test('companies without a file get safe initials',()=>{
  assert.equal(initials('BI Group'),'BI');assert.equal(initials('ТОО Дилан-Куш'),'ДК');
  assert.equal(companyMark('ТОО Дилан-Куш'),null);
});
