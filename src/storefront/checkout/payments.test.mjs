import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfPayment} from './payments.js';

test('bank identification accepts Persian card digits', () => {
  assert.equal(vfPayment.bankOf('۶۰۳۷۹۹۰۰۰۰۰۰۰۰۰۰').en, 'Bank Melli');
});

test('card validation rejects a number with an invalid checksum', () => {
  assert.equal(vfPayment.luhn('1111111111111111'), false);
});
