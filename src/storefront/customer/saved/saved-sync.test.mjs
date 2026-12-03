import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {test} from 'node:test';
import {createSavedSync} from './saved-sync.js';

test('saved-list synchronization waits for restoration and drops responses from a prior mount', async () => {
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const loads = [first, second];
  const api = {live: true, loadSaved: () => loads.shift().promise};
  const state = {ready: false, customerId: 'guest', saved: []};
  const sessionState = {getSnapshot: () => state, update: patch => Object.assign(state, patch)};
  const saved = createSavedSync(sessionState, () => api, null);

  saved.setSaved(['VF-8RD5WN']);
  saved.mount();
  assert.equal(loads.length, 2);
  state.ready = true;
  saved.load();
  assert.equal(loads.length, 1);
  assert.equal(saved.loading, true);

  saved.unmount();
  saved.setSaved([]);
  saved.mount();
  first.resolve(['VF-7K2M4Q']);
  await setImmediate();
  assert.deepEqual(state.saved, ['VF-8RD5WN']);
  assert.equal(saved.loading, true);

  second.resolve(['VF-3HX9TP']);
  await setImmediate();
  assert.deepEqual(state.saved, ['VF-3HX9TP']);
  assert.equal(saved.loading, false);
});

test('saved-list failures remain owned by unresolved actions and hydration', async t => {
  const load = Promise.withResolvers();
  const writes = [];
  const write = () => {
    const request = Promise.withResolvers();
    writes.push(request);
    return request.promise;
  };
  const track = {event: t.mock.fn(), item: product => ({item_id: product.id})};
  const api = {live: true, loadSaved: () => load.promise, saveItem: write, unsaveItem: write};
  const state = {ready: true, customerId: 'guest', lang: 'en', saved: [], announcement: ''};
  const sessionState = {getSnapshot: () => state, update: patch => Object.assign(state, patch)};
  const saved = createSavedSync(sessionState, () => api, track);
  saved.mount();

  const first = 'VF-7K2M4Q';
  const second = 'VF-3HX9TP';
  const fail = async id => {
    const pending = saved.toggle(id);
    writes.at(-1).reject(new Error('Offline'));
    await pending;
  };
  const succeed = async (id, value) => {
    const pending = saved.toggle(id);
    writes.at(-1).resolve(value);
    await pending;
  };

  await fail(first);
  await fail(second);
  assert.deepEqual(
    track.event.mock.calls.map(call => call.arguments),
    [
      ['add_to_wishlist', {items: [{item_id: first}]}],
      ['add_to_wishlist', {items: [{item_id: second}]}]
    ]
  );
  await succeed(first, null);
  assert.equal(state.integrationError, true);
  await succeed(first, true);
  assert.equal(state.integrationError, true);
  await succeed(second, true);
  assert.equal(state.integrationError, false);
  assert.equal(state.announcement, '');

  const earlier = saved.toggle(first);
  const earlierWrite = writes.at(-1);
  await succeed(first, true);
  earlierWrite.reject(new Error('Earlier failure'));
  await earlier;
  assert.equal(state.integrationError, false);

  const stillPending = saved.toggle(first);
  const pendingWrite = writes.at(-1);
  await succeed(first, null);
  pendingWrite.reject(new Error('Unresolved failure'));
  await stillPending;
  assert.equal(state.integrationError, true);

  load.reject(new Error('Initial load failed'));
  await setImmediate();
  sessionState.update({announcement: 'Unrelated announcement'});
  await succeed(first, true);
  assert.equal(state.integrationError, true);
  assert.equal(state.announcement, 'Unrelated announcement');
});
