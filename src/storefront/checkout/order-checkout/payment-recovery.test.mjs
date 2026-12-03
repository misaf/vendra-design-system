import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfKeepPayment, vfSimulatedBank, vfVerifyPayment} from './payment-recovery.js';

function installGlobal(t, name, value) {
  const original = Object.getOwnPropertyDescriptor(globalThis, name);
  Object.defineProperty(globalThis, name, {value, configurable: true});
  t.after(() => {
    if (original) Object.defineProperty(globalThis, name, original);
    else delete globalThis[name];
  });
}

test('the simulated bank preserves the localized checkout path and puts the return query in GET fields', t => {
  installGlobal(t, 'location', {href: 'https://store.example/demo/fa/checkout/'});
  assert.deepEqual(vfSimulatedBank('?payment=return&order=VN-1&result=failed'), {
    url: '/demo/fa/checkout/',
    method: 'GET',
    fields: {payment: 'return', order: 'VN-1', result: 'failed'}
  });
});

test('the demo bank only confirms a saved payment for the matching order in this tab', t => {
  const storage = new Map();
  installGlobal(t, 'sessionStorage', {
    getItem: key => storage.get(key) ?? null,
    setItem: (key, value) => storage.set(key, value),
    removeItem: key => storage.delete(key)
  });
  t.mock.timers.enable({apis: ['setTimeout']});
  const record = {id: 'VN-1', method: 'online', customerId: 'guest'};
  const confirmed = t.mock.fn(() => vfKeepPayment(null));
  let payment;
  const callbacks = {
    setPayment: next => (payment = next),
    onPaid: confirmed,
    signal: new AbortController().signal
  };
  assert.equal(vfKeepPayment(record), true);

  vfVerifyPayment('VN-2', 'paid', callbacks);
  assert.deepEqual(payment, {status: 'pending', record: null, number: 'VN-2'});

  for (const result of ['failed', 'pending']) {
    vfVerifyPayment(record.id, result, callbacks);
    assert.equal(payment.status, 'verifying');
    t.mock.timers.tick(900);
    assert.deepEqual(payment, {status: result, record, number: record.id});
  }
  assert.equal(confirmed.mock.callCount(), 0);

  vfVerifyPayment(record.id, 'paid', callbacks);
  assert.equal(payment.status, 'verifying');
  t.mock.timers.tick(900);
  assert.equal(confirmed.mock.callCount(), 1);
  assert.deepEqual(confirmed.mock.calls[0].arguments, [record]);

  vfVerifyPayment(record.id, 'paid', callbacks);
  assert.deepEqual(payment, {status: 'pending', record: null, number: record.id});
});

test('a demo payment return cannot read the previous customer’s recovery record', t => {
  const stored = new Map();
  installGlobal(t, 'window', {});
  installGlobal(t, 'sessionStorage', {
    getItem: key => stored.get(key) ?? null,
    setItem: (key, value) => stored.set(key, value)
  });
  let phone = '09120000000';
  installGlobal(t, 'localStorage', {
    getItem: key => (key === 'vf-account-phone' ? phone : null)
  });
  t.mock.timers.enable({apis: ['setTimeout']});
  const record = {id: 'VN-PRIVATE', preferredLocale: 'fa', customerId: phone};
  let payment;
  const callbacks = {
    onPaid: t.mock.fn(),
    setPayment: next => (payment = next),
    signal: new AbortController().signal
  };
  assert.equal(vfKeepPayment(record), true);
  phone = '09121111111';
  vfVerifyPayment(record.id, 'paid', callbacks);
  assert.equal(payment.status, 'pending');
  assert.equal(payment.record, null);
  assert.equal(callbacks.onPaid.mock.callCount(), 0);

  phone = record.customerId;
  vfVerifyPayment(record.id, 'paid', callbacks);
  t.mock.timers.tick(900);
  assert.deepEqual(callbacks.onPaid.mock.calls[0].arguments, [record]);
});

test('a canceled check cannot complete a payment after its checkout leaves', async t => {
  const record = {id: 'VN-1', customerId: 'guest'};
  installGlobal(t, 'sessionStorage', {getItem: () => JSON.stringify(record)});
  t.mock.timers.enable({apis: ['setTimeout']});
  const response = Promise.withResolvers();
  const onPaid = t.mock.fn();
  const setPayment = t.mock.fn();
  const demo = new AbortController();
  vfVerifyPayment(record.id, 'paid', {setPayment, onPaid, signal: demo.signal});
  demo.abort();

  const live = new AbortController();
  vfVerifyPayment(
    record.id,
    'paid',
    {setPayment, onPaid, signal: live.signal},
    {live: true, orderPayment: () => response.promise}
  );
  live.abort();
  response.resolve({status: 'paid', reference: '123'});
  await response.promise;
  t.mock.timers.tick(900);

  assert.equal(onPaid.mock.callCount(), 0);
  assert.deepEqual(
    setPayment.mock.calls.map(call => call.arguments[0].status),
    ['verifying', 'verifying']
  );
});
