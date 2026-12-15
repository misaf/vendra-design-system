import assert from 'node:assert/strict';
import {test} from 'node:test';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfSampleBag} from '../../cart/cart-lines.js';
import {vfDeliveryDate, vfDeliverySlots} from '../../delivery/delivery-schedule.js';
import {vfTotals} from '../../pricing/order-totals.js';
import {submitOrder} from './submit-order.js';

function setup(t, checkout) {
  const track = {event: t.mock.fn()};
  const api = {live: true, checkout};
  const saved = new Map();
  const globals = {
    window: {},
    localStorage: {getItem: () => null},
    sessionStorage: {
      getItem: key => saved.get(key),
      setItem: (key, value) => saved.set(key, value),
      removeItem: key => saved.delete(key)
    }
  };
  for (const [name, value] of Object.entries(globals)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable: true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  t.mock.method(VF_NAV, 'focusById', () => {});
  const now = new Date('2026-10-05T09:00:00+03:30');
  t.mock.timers.enable({apis: ['Date'], now});
  const items = vfSampleBag();
  const date = vfDeliveryDate({zone: 'central'}, now, items);
  const slot = vfDeliverySlots(date, now).find(window => !window.closed).start;
  const delivery = {
    zone: 'central',
    name: 'Recipient',
    phone: '09120000000',
    sender: 'Buyer',
    senderPhone: '09121111111',
    address: 'Street 12',
    location: {lat: 35.8352, lng: 50.975},
    date,
    slot
  };
  const props = {store: {customerId: 'guest'}};
  const submission = {};
  const options = {
    items,
    delivery,
    totals: vfTotals(items, delivery),
    method: 'card',
    usable: true,
    receiptChanged: false,
    receipt: {last4: '1234', ref: 'ORIGINAL-RECEIPT'},
    submissionLock: {current: false},
    updateSubmission: patch => Object.assign(submission, patch),
    lang: 'fa',
    setPayment: t.mock.fn(),
    completeOrder: t.mock.fn()
  };
  return {props, submission, options, api, track};
}

test('a checkout retry keeps the original receipt, lines and delivery while the draft changes', async t => {
  const response = Promise.withResolvers();
  let attempts = 0;
  const checkout = t.mock.fn(() =>
    ++attempts === 1 ? response.promise : Promise.resolve({number: 'VN-RETRIED'})
  );
  const {props, submission, options, api, track} = setup(t, checkout);
  const first = submitOrder(props, options, api, track);
  await submitOrder(props, options, api, track);
  assert.equal(checkout.mock.callCount(), 1);
  response.reject({kind: 'timeout'});
  await first;
  assert.ok(submission.unconfirmedAttempt);
  assert.equal(options.completeOrder.mock.callCount(), 0);

  const newer = {
    ...options,
    receipt: {last4: '9999', ref: 'NEW-RECEIPT'},
    items: options.items.map(line => ({...line, qty: 2})),
    delivery: {...options.delivery, date: '2000-01-01', name: 'Another recipient'}
  };
  await submitOrder(props, newer, api, track);
  const requests = checkout.mock.calls.map(call => call.arguments[0]);
  assert.equal(requests.length, 2);
  assert.equal(requests[0].paymentReference, '1234 ORIGINAL-RECEIPT');
  assert.deepEqual(requests[1], requests[0]);
  const keys = checkout.mock.calls.map(call => call.arguments[1]);
  assert.match(keys[0], /^[0-9a-f-]{36}$/);
  assert.equal(keys[1], keys[0]);
  assert.deepEqual(
    track.event.mock.calls.map(call => call.arguments),
    [
      ['add_payment_info', {payment_type: 'card'}],
      ['add_payment_info', {payment_type: 'card'}]
    ]
  );
  const [placed] = options.completeOrder.mock.calls[0].arguments;
  assert.equal(placed.id, 'VN-RETRIED');
  assert.equal(placed.lines[0].qty, 1);
  assert.equal(placed.delivery.name, 'Recipient');
  assert.equal(placed.preferredLocale, 'fa');
  assert.equal(submission.unconfirmedAttempt, null);
});

test('live checkout creates an idempotency key without crypto.randomUUID', async t => {
  t.mock.getter(globalThis, 'crypto', () => ({getRandomValues: bytes => bytes.fill(0xab)}));
  const checkout = t.mock.fn(async () => ({number: 'VN-FALLBACK'}));
  const {props, options, api, track} = setup(t, checkout);

  await submitOrder(props, options, api, track);

  assert.equal(checkout.mock.callCount(), 1);
  assert.equal(checkout.mock.calls[0].arguments[1], 'abababab-abab-4bab-abab-abababababab');
  assert.equal(options.completeOrder.mock.calls[0].arguments[0].id, 'VN-FALLBACK');
});

test('online checkout does not send an order if its recovery record cannot be saved', async t => {
  const checkout = t.mock.fn();
  const {props, submission, options, api, track} = setup(t, checkout);
  const original = Object.getOwnPropertyDescriptor(globalThis, 'sessionStorage');
  Object.defineProperty(globalThis, 'sessionStorage', {
    configurable: true,
    value: {
      setItem() {
        throw new Error('Storage full');
      }
    }
  });
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'sessionStorage', original);
    else delete globalThis.sessionStorage;
  });

  await submitOrder(props, {...options, method: 'online'}, api, track);
  assert.equal(checkout.mock.callCount(), 0);
  assert.equal(options.completeOrder.mock.callCount(), 0);
  assert.equal(submission.paymentSaveError, true);
  assert.equal(submission.busy, false);
  assert.equal(options.submissionLock.current, false);
});
