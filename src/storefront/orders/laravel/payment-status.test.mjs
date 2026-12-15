import assert from 'node:assert/strict';
import {test} from 'node:test';
import {loadOrderPayment} from './payment-status.js';

test('queries payment state for the exact order again after a fresh return', async () => {
  const calls = [];
  let paymentStatus = 'awaiting';
  const fetchPayment = async (method, path) => {
    calls.push([method, path]);
    return {
      member: [
        {number: 'OTHER', paymentStatus: 'paid'},
        {number: 'ORD/42', status: 'confirmed', paymentStatus}
      ]
    };
  };
  assert.deepEqual(await loadOrderPayment(fetchPayment, 'ORD/42'), {
    status: 'pending',
    reference: null,
    amount: null
  });
  paymentStatus = 'paid';
  assert.deepEqual(await loadOrderPayment(fetchPayment, 'ORD/42'), {
    status: 'paid',
    reference: null,
    amount: null
  });
  assert.deepEqual(
    calls,
    Array.from({length: 2}, () => ['GET', '/api/sales/orders?number=ORD%2F42'])
  );
});

test('rejects unusable results and keeps payment separate from fulfillment state', async () => {
  const order = {number: 'ORD-1', status: 'completed'};
  for (const result of [
    {member: [order]},
    {member: [{...order, paymentStatus: 'constructor'}]},
    {member: [{...order, number: 'OTHER', paymentStatus: 'paid'}]},
    {
      member: [
        {...order, paymentStatus: 'paid'},
        {...order, paymentStatus: 'awaiting'}
      ]
    },
    {member: order}
  ]) {
    assert.equal(await loadOrderPayment(async () => result, 'ORD-1'), null);
  }
});
