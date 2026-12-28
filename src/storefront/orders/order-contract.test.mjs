import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  decodeOrderDetail,
  decodeOrderHistory,
  decodeOwnedOrder,
  orderResourceId
} from './order-contract.ts';
import {orderCard, orderProgress, orderTone} from './customer-orders/order-presentation.ts';

const scope = {customerId: 7, expiresAt: new Date(Date.now() + 60000).toISOString()};
const summary = {
  id: 42,
  number: 'ORD-42',
  status: 'pending',
  currencyCode: 'IRT',
  totalAmount: 270000,
  placedAt: '2026-12-20T00:00:00Z'
};
const detail = {
  ...summary,
  itemsAmount: 250000,
  deliveryAmount: 20000,
  scheduledDeliveryDate: '2026-12-23',
  lines: [{id: 21, name: 'Roses', quantity: 1, lineAmount: 250000}]
};

test('decodes only owned, unexpired browser order data and projects safe fields', () => {
  const history = {...scope, orders: [{...summary, paymentReference: 'private'}], hasNext: true};
  assert.deepEqual(decodeOrderHistory(history, 7), {...scope, orders: [summary], hasNext: true});
  assert.equal(decodeOrderHistory(history, 8), null);
  assert.equal(decodeOrderHistory({...history, expiresAt: '2000-01-01'}, 7), null);
  assert.equal(decodeOrderHistory({...history, orders: [summary, summary]}, 7), null);
  assert.equal(decodeOrderHistory({...history, hasNext: 'true'}, 7), null);
  assert.deepEqual(
    decodeOwnedOrder({...scope, order: {...detail, cardMessage: 'private'}}, 7, 42),
    {...scope, order: detail}
  );
  assert.equal(decodeOwnedOrder({...scope, order: detail}, 7, 43), null);
  for (const changes of [
    {totalAmount: -1},
    {deliveryAmount: '20000'},
    {scheduledDeliveryDate: 'nonsense'},
    {scheduledDeliveryDate: '2026-02-31'},
    {lines: [...detail.lines, ...detail.lines]},
    {lines: [{...detail.lines[0], quantity: 0}]},
    {placedAt: false},
    {currencyCode: 'BAD CODE'}
  ])
    assert.equal(decodeOrderDetail({...detail, ...changes}), null);
  assert.equal(orderResourceId('042'), null);
  assert.equal(orderResourceId('42'), 42);
});

test('maps actual Laravel order statuses, localized cards and legacy query links without guessing milestones', () => {
  for (const [status, current, tone] of [
    ['pending', 0, 'warning'],
    ['confirmed', 1, 'info'],
    ['completed', 2, 'success']
  ]) {
    const progress = orderProgress(status, 'en');
    assert.equal(progress.current, current);
    assert.deepEqual(
      progress.steps.map(step => step.label),
      ['Pending', 'Confirmed', 'Completed']
    );
    assert.equal(progress.status, status === 'completed' ? 'done' : 'active');
    assert.equal(orderTone(status), tone);
  }
  assert.equal(orderProgress('cancelled', 'fa'), null);
  assert.equal(orderProgress('unrecognized', 'en'), null);
  assert.equal(orderTone('toString'), 'neutral');
  const card = orderCard(summary, 'fa', undefined, 'مشاهدهٔ سفارش');
  assert.equal(card.id, 'ORD-42');
  assert.equal(card.status, 'در انتظار');
  assert.match(card.total, /۲۷۰٬۰۰۰ تومان/);
  assert.match(card.href, /\/fa\/track\/\?order=42$/);
});
