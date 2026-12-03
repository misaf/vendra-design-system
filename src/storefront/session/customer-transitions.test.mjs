import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfEmptyCustomer} from '../customer/customer-draft.js';
import {vfSwitchSessionCustomer} from './customer-transitions.js';

const buyer = '09121112233';
const anotherBuyer = '09120000000';
const order = (id, senderPhone) => ({id, delivery: {senderPhone}});

test('signing in from checkout claims matching guest orders and moves only the guest draft', () => {
  const claimed = order('VN-OWN', buyer);
  const leftover = order('VN-OTHER', anotherBuyer);
  const previous = {...vfEmptyCustomer(), orders: [claimed]};
  const guest = {
    ...vfEmptyCustomer(),
    customerId: 'guest',
    customers: {[buyer]: previous},
    orders: [claimed, leftover],
    order: claimed,
    lastOrder: claimed,
    delivery: {name: 'Recipient'},
    paymentDraft: {method: 'card', last4: '1234'}
  };
  const {patch, signedOut} = vfSwitchSessionCustomer(guest, buyer, true);
  assert.deepEqual(signedOut, []);
  assert.deepEqual(patch.orders, [claimed]);
  assert.equal(patch.lastOrder, claimed);
  assert.deepEqual(patch.delivery, guest.delivery);
  assert.deepEqual(patch.paymentDraft, guest.paymentDraft);
  assert.deepEqual(patch.customers.guest.orders, [leftover]);
  assert.equal(patch.customers.guest.order, null);
  assert.deepEqual(patch.customers.guest.paymentDraft, vfEmptyCustomer().paymentDraft);
  assert.deepEqual(guest.orders, [claimed, leftover]);
});

test('signing out restores guest history and marks signed-in customers for late-order rejection', () => {
  const guestOrder = order('VN-GUEST', anotherBuyer);
  const guest = {...vfEmptyCustomer(), orders: [guestOrder]};
  const active = {
    ...vfEmptyCustomer(),
    customerId: buyer,
    customers: {guest, [anotherBuyer]: vfEmptyCustomer()},
    orders: [order('VN-PRIVATE', buyer)]
  };
  const {patch, signedOut} = vfSwitchSessionCustomer(active, 'guest', false);
  assert.deepEqual(new Set(signedOut), new Set([buyer, anotherBuyer]));
  assert.deepEqual(patch.orders, [guestOrder]);
  assert.deepEqual(patch.customers, {guest});
});
