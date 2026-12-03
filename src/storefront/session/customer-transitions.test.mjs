import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfEmptyCustomer} from '../customer/customer-draft.js';
import {
  vfCheckoutSnapshot,
  vfCompleteSessionOrder,
  vfSwitchSessionCustomer
} from './customer-transitions.js';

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

test('checkout completion clears only the bag and draft that were submitted', () => {
  const submitted = {
    ...vfEmptyCustomer(),
    customerId: buyer,
    bag: [{id: 'VF-7K2M4Q', qty: 1}],
    paymentDraft: {last4: '1234'}
  };
  const accepted = {
    ...order('VN-A', buyer),
    customerId: buyer,
    checkoutSnapshot: vfCheckoutSnapshot(submitted)
  };
  const completed = vfCompleteSessionOrder(submitted, accepted, new Set());
  assert.deepEqual(completed.bag, []);
  assert.deepEqual(completed.paymentDraft, vfEmptyCustomer().paymentDraft);
  assert.equal(completed.order, accepted);

  const changed = {...submitted, bag: [{id: 'VF-7K2M4Q', qty: 2}]};
  const late = vfCompleteSessionOrder(changed, accepted, new Set());
  assert.equal(late.order, null);
  assert.equal(late.checkoutNotice, accepted);
  assert.deepEqual(late.orders, [accepted]);
  assert.equal('bag' in late, false);
  assert.equal('paymentDraft' in late, false);
  assert.equal(vfCompleteSessionOrder({...changed, ...late}, accepted, new Set()), null);
});

test('a late order can update another signed-in customer only while that account is retained', () => {
  const accepted = {...order('VN-B', buyer), customerId: buyer};
  const active = {...vfEmptyCustomer(), customerId: anotherBuyer, customers: {}};
  const patch = vfCompleteSessionOrder(active, accepted, new Set());
  assert.deepEqual(Object.keys(patch), ['customers']);
  assert.deepEqual(patch.customers[buyer].orders, [accepted]);
  assert.equal(vfCompleteSessionOrder({...active, ...patch}, accepted, new Set()), null);
  assert.equal(vfCompleteSessionOrder(active, accepted, new Set([buyer])), null);
  assert.equal(vfCompleteSessionOrder({...active, customerId: 'guest'}, accepted, new Set()), null);
});
