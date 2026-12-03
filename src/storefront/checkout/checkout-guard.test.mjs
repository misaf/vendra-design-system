import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfSampleBag} from '../cart/cart-lines.js';
import {vfDeliveryDate, vfDeliverySlots} from '../delivery/delivery-schedule.js';
import {vfCheckoutBlocked, vfCheckoutFallback} from './checkout-guard.js';

test('checkout routes customers back to the bag or delivery step that needs attention', t => {
  const now = new Date('2026-10-05T09:00:00+03:30');
  t.mock.timers.enable({apis: ['Date'], now});
  const bag = vfSampleBag();
  const delivery = {
    name: 'Recipient',
    phone: '09120000000',
    sender: 'Buyer',
    senderPhone: '09121111111',
    zone: 'central',
    address: 'Street 12',
    location: {lat: 35.8352, lng: 50.975}
  };
  const date = vfDeliveryDate(delivery, now, bag);
  const slot = vfDeliverySlots(date, now).find(window => !window.closed).start;
  const ready = {...delivery, date, slot};

  for (const lang of ['en', 'fa']) {
    assert.equal(vfCheckoutBlocked({bag, delivery: ready}), false);
    for (const [state, step] of [
      [{bag: [], delivery: ready}, 'bag'],
      [{bag, delivery: {...ready, slot: null}}, 'delivery'],
      [{bag, delivery: {...ready, date: '2000-01-01'}}, 'delivery'],
      [{bag, delivery}, 'delivery'],
      [{bag, delivery: ready, priceChanges: {[bag[0].id]: {from: 1, to: bag[0].unit}}}, 'bag']
    ]) {
      assert.equal(vfCheckoutBlocked(state), true);
      assert.deepEqual(vfCheckoutFallback(state, lang), {lang, view: 'bag', step});
    }
  }
});
