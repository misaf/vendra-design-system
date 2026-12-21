import assert from 'node:assert/strict';
import {test} from 'node:test';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  clearCheckoutAttempt,
  findCheckoutAttempt,
  keepCheckoutAttempt,
  keepCheckoutReceipt
} from './checkout-attempt-storage.js';
import {
  acknowledgeOrder,
  liveCheckoutScope,
  placeOrder,
  prepareOrder,
  restoreOrder
} from './place-order.ts';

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

test('live placement retries the same order after a committed response is lost and checkout reloads', async t => {
  fakeSessionStorage(t);
  const scope = liveCheckoutScope('flowers', 42);
  const review = {review: 'original-review', key: 'original-key'};
  const order = {id: 7, number: 'ORDER-7', currencyCode: 'USD', totalAmount: 6300};
  const orders = new Map();
  const requests = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    const key = new Headers(init.headers).get('Idempotency-Key');
    requests.push({url, method: init.method, key, body: init.body});
    if (orders.has(key))
      return Response.json({customerId: 42, order: orders.get(key)}, {status: 201});
    orders.set(key, order);
    throw new TypeError('Connection dropped after the order committed');
  });

  // Simulate leaving the page and discarding the in-memory attempt after the failed request.
  {
    const first = placeOrder(scope, prepareOrder(scope, review));
    assert.equal(restoreOrder(scope)?.kind, 'pending');
    assert.deepEqual(await first, {kind: 'pending'});
  }
  assert.equal(orders.size, 1);
  assert.equal(restoreOrder(liveCheckoutScope('flowers', 43)), null);

  const reloaded = restoreOrder(liveCheckoutScope('flowers', 42));
  assert.equal(reloaded?.kind, 'pending');
  const confirmed = await placeOrder(scope, reloaded.attempt);
  assert.deepEqual(confirmed, {kind: 'confirmed', confirmation: {key: review.key, order}});
  assert.equal(requests.length, 2);
  assert.match(requests[0].url, /\/api\/customer-ordering\/\?action=place$/);
  assert.equal(requests[0].method, 'POST');
  assert.equal(requests[0].key, review.key);
  assert.deepEqual(JSON.parse(requests[0].body), {review: review.review, customerId: 42});
  assert.deepEqual(requests[1], requests[0]);
  assert.equal(orders.size, 1);

  assert.deepEqual(restoreOrder(scope), confirmed);
  acknowledgeOrder(scope, confirmed.confirmation.key);
  assert.equal(restoreOrder(scope), null);
});

test('live placement clears recovery only after a definitive checkout refusal', async t => {
  fakeSessionStorage(t);
  const scope = liveCheckoutScope('flowers', 42);
  const attempt = prepareOrder(scope, {review: 'opaque', key: 'current-key'});
  const responses = [
    new Response(null, {status: 401}),
    new Response(null, {status: 409}),
    Response.json({code: 'unexpected'}, {status: 422}),
    Response.json({code: 'bag'}, {status: 422})
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());

  for (const kind of ['guest', 'conflict', 'pending']) {
    assert.deepEqual(await placeOrder(scope, attempt), {kind});
    assert.equal(restoreOrder(scope)?.kind, 'pending');
  }
  assert.deepEqual(await placeOrder(scope, attempt), {kind: 'refused', code: 'bag'});
  assert.equal(restoreOrder(scope), null);
});
