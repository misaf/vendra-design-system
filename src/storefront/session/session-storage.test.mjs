import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfPersistSession, vfReadSession, vfSessionCustomer} from './session-storage.js';

test('legacy saved items and delivery belong to the customer who last used the tab', t => {
  const key = 'vendra-template:/';
  const first = '09120000000';
  const second = '09121111111';
  const values = new Map([
    [
      key,
      JSON.stringify({
        customerId: first,
        saved: ['VF-7K2M4Q'],
        delivery: {address: 'First address', slot: '12'}
      })
    ]
  ]);
  const storage = {
    getItem: key => values.get(key) ?? null,
    setItem: (key, value) => values.set(key, value)
  };
  for (const [name, value] of [
    ['window', {}],
    ['sessionStorage', storage]
  ]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable: true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }

  const previous = vfReadSession(key);
  assert.deepEqual(vfSessionCustomer(previous, first).saved, ['VF-7K2M4Q']);
  const {address, slot} = vfSessionCustomer(previous, first).delivery;
  assert.equal(address, 'First address');
  assert.equal(slot, null);
  assert.deepEqual(vfSessionCustomer(previous, second), {});

  vfPersistSession(key, {
    customerId: second,
    customers: previous.customers,
    bag: [],
    saved: ['VF-3HX9TP'],
    delivery: {address: 'Second address', slot: '16'},
    paymentDraft: {ref: 'RECEIPT-2'},
    orders: []
  });
  const persisted = vfReadSession(key);
  assert.deepEqual(persisted.saved, ['VF-3HX9TP']);
  assert.deepEqual(vfSessionCustomer(persisted, first).saved, ['VF-7K2M4Q']);
  assert.deepEqual(vfSessionCustomer(persisted, second).saved, ['VF-3HX9TP']);
  assert.equal(vfSessionCustomer(persisted, second).delivery.slot, '16');
  assert.equal(vfSessionCustomer(persisted, second).paymentDraft.ref, 'RECEIPT-2');
  assert.deepEqual(vfSessionCustomer(persisted, 'guest'), {});
});
