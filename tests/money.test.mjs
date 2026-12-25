import test from 'node:test';
import assert from 'node:assert/strict';
import {formatMoney,plain} from '../web/src/core/money.js';

test('money fields get thousands separators and read back as numbers',()=>{
  assert.equal(formatMoney('1000000'),'1,000,000');
  assert.equal(formatMoney('20 000 000 ₸'),'20,000,000');
  assert.equal(formatMoney('1,00'),'100');
  assert.equal(formatMoney('007000'),'7,000');
  assert.equal(formatMoney('1234.5'),'1,234.5');
  assert.equal(formatMoney('0'),'0');
  assert.equal(formatMoney(''),'');
  assert.equal(Number(plain(formatMoney('20000000'))),20000000);
});
