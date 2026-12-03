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
  const page = {
    setState({payment}) {
      this.payment = payment;
    },
    _paid: confirmed
  };
  assert.equal(vfKeepPayment(record), true);

  vfVerifyPayment(page, 'VN-2', 'paid');
  assert.deepEqual(page.payment, {status: 'pending', record: null, number: 'VN-2'});

  for (const result of ['failed', 'pending']) {
    vfVerifyPayment(page, record.id, result);
    assert.equal(page.payment.status, 'verifying');
    t.mock.timers.tick(900);
    assert.deepEqual(page.payment, {status: result, record, number: record.id});
  }
  assert.equal(confirmed.mock.callCount(), 0);

  vfVerifyPayment(page, record.id, 'paid');
  assert.equal(page.payment.status, 'verifying');
  t.mock.timers.tick(900);
  assert.equal(confirmed.mock.callCount(), 1);
  assert.deepEqual(confirmed.mock.calls[0].arguments, [record]);

  vfVerifyPayment(page, record.id, 'paid');
  assert.deepEqual(page.payment, {status: 'pending', record: null, number: record.id});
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
  const page = {
    _paid: t.mock.fn(),
    setState({payment}) {
      this.payment = payment;
    }
  };
  assert.equal(vfKeepPayment(record), true);
  phone = '09121111111';
  vfVerifyPayment(page, record.id, 'paid');
  assert.equal(page.payment.status, 'pending');
  assert.equal(page.payment.record, null);
  assert.equal(page._paid.mock.callCount(), 0);

  phone = record.customerId;
  vfVerifyPayment(page, record.id, 'paid');
  t.mock.timers.tick(900);
  assert.deepEqual(page._paid.mock.calls[0].arguments, [record]);
});
