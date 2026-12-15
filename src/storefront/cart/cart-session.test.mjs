import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCartActionOwner} from './cart-session.js';
import {vfSampleBag} from './cart-lines.js';

test('a stale cart control cannot edit the current customer’s bag or checkout state', () => {
  const sampleLines = vfSampleBag();
  const id = sampleLines[0].id;
  let snapshot = {customerId: 'first', bag: sampleLines, delivery: {date: '2026-01-01'}};
  const cartFor = createCartActionOwner({
    getSnapshot: () => snapshot,
    update(change) {
      const patch = change(snapshot);
      if (patch) snapshot = {...snapshot, ...patch};
    },
    sampleLines
  });
  const first = cartFor('first');
  assert.equal(first, cartFor('first'));
  first.setCard(id, 'First customer');
  assert.equal(snapshot.bag[0].card, 'First customer');
  snapshot = {...snapshot, customerId: 'second', bag: sampleLines, order: {id: 'second-order'}};
  first.setQty(id, 4);
  const second = cartFor('second');
  first.reset();
  assert.equal(snapshot.bag, sampleLines);
  assert.equal(snapshot.order.id, 'second-order');
  assert.deepEqual(first.reprice(), []);
  second.setCard(id, 'Second customer');
  assert.equal(snapshot.bag[0].card, 'Second customer');
  snapshot = {...snapshot, customerId: 'first', bag: sampleLines};
  const firstAgain = cartFor('first');
  first.remove(id);
  assert.equal(snapshot.bag, sampleLines);
  firstAgain.remove(id);
  assert.ok(snapshot.bag.every(line => line.id !== id));
});
