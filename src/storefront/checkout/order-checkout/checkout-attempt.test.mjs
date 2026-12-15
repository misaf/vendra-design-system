import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  clearCheckoutAttempt,
  findCheckoutAttempt,
  keepCheckoutAttempt
} from './checkout-attempt-storage.js';

test('copies the checkout request independently of later draft changes', () => {
  const request = {cartToken: 'cart', recipientName: 'First'};
  const attempt = checkoutAttempt({customerId: 'owner'}, request, 'original-key');
  request.recipientName = 'Second';
  assert.equal(attempt.request.recipientName, 'First');
  assert.equal(attempt.key, 'original-key');
  assert.ok(Object.isFrozen(attempt.request));
});

test('scopes restored attempts to the tenant, backend, and customer', t => {
  const stored = new Map();
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      getItem: key => stored.get(key),
      setItem: (key, value) => stored.set(key, value),
      removeItem: key => stored.delete(key)
    }
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });
  const scope = {tenant: 'flowers', backend: 'https://api.example.test', customerId: 'owner'};
  const attempt = checkoutAttempt({customerId: 'owner'}, {cartToken: 'cart'}, 'original-key');
  assert.equal(keepCheckoutAttempt(scope, attempt), true);
  assert.deepEqual(findCheckoutAttempt(scope), attempt);
  assert.equal(findCheckoutAttempt({...scope, tenant: 'another'}), null);
  assert.equal(findCheckoutAttempt({...scope, backend: 'https://other.example.test'}), null);
  assert.equal(findCheckoutAttempt({...scope, customerId: 'second'}), null);
  clearCheckoutAttempt(scope, 'different-key');
  assert.deepEqual(findCheckoutAttempt(scope), attempt);
  clearCheckoutAttempt(scope, 'original-key');
  assert.equal(findCheckoutAttempt(scope), null);
});
