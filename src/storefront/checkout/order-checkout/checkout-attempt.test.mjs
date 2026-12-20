import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  clearCheckoutAttempt,
  findCheckoutAttempt,
  keepCheckoutAttempt,
  keepCheckoutReceipt
} from './checkout-attempt-storage.js';

test('copies the checkout request independently of later draft changes', () => {
  const request = {cartToken: 'cart', recipientName: 'First'};
  const attempt = checkoutAttempt({customerId: 'owner'}, request, 'original-key');
  request.recipientName = 'Second';
  assert.equal(attempt.request.recipientName, 'First');
  assert.equal(attempt.key, 'original-key');
  assert.ok(Object.isFrozen(attempt.request));
});

function fakeSessionStorage(t) {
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
}

test('scopes restored attempts to the tenant, backend, and customer', t => {
  fakeSessionStorage(t);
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

test('preserves a confirmed order across checkout remounts until its receipt is shown', t => {
  fakeSessionStorage(t);
  const scope = {tenant: 'flowers', backend: 'https://api.example.test', customerId: 42};
  const attempt = checkoutAttempt({customerId: 42}, {review: 'opaque'}, 'current-key');
  const receipt = {id: 7, number: 'ORDER-7', currencyCode: 'USD', totalAmount: 6300};
  assert.equal(keepCheckoutAttempt(scope, attempt), true);

  assert.equal(keepCheckoutReceipt(scope, 'older-key', receipt), false);
  assert.deepEqual(findCheckoutAttempt(scope), attempt);
  assert.equal(keepCheckoutReceipt(scope, attempt.key, receipt), true);

  const restored = findCheckoutAttempt(scope);
  assert.deepEqual(restored.record.receipt, receipt);
  assert.deepEqual(restored.request, attempt.request);
  assert.equal(findCheckoutAttempt({...scope, customerId: 43}), null);

  clearCheckoutAttempt(scope, restored.key);
  assert.equal(findCheckoutAttempt(scope), null);
});
