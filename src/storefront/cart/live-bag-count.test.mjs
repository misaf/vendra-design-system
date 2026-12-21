import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLiveBagCount} from './live-bag-count.ts';

test('publishes the Laravel quantity and clears it at session expiry', async t => {
  const now = new Date('2026-10-05T12:00:00Z');
  t.mock.timers.enable({apis: ['Date', 'setTimeout'], now});
  const expiresAt = new Date(+now + 1000).toISOString();
  const bag = createLiveBagCount(async () => ({count: 3, expiresAt}));
  const badges = [];
  const unsubscribe = bag.subscribe(() => badges.push(bag.getSnapshot()));

  await bag.refresh();
  assert.equal(bag.getSnapshot(), 3);
  t.mock.timers.tick(1000);
  assert.equal(bag.getSnapshot(), 0);
  await bag.refresh();
  assert.deepEqual(badges, [3, 0]);
  unsubscribe();
});

test('ignores a late response from a previous customer after a fresh read', async t => {
  t.mock.timers.enable({apis: ['Date', 'setTimeout']});
  const expiresAt = new Date(Date.now() + 1000).toISOString();
  const requests = [];
  const bag = createLiveBagCount(
    signal => new Promise(resolve => requests.push({signal, resolve}))
  );
  const old = bag.refresh();
  bag.clear();
  assert.equal(requests[0].signal.aborted, true);

  const next = bag.refresh();
  requests[1].resolve({count: 1, expiresAt});
  await next;
  requests[0].resolve({count: 4, expiresAt});
  await old;
  assert.equal(bag.getSnapshot(), 1);

  const guest = bag.refresh();
  assert.equal(bag.getSnapshot(), 0);
  requests[2].resolve(null);
  await guest;
  assert.equal(bag.getSnapshot(), 0);
});
