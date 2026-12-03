import assert from 'node:assert/strict';
import {setImmediate} from 'node:timers/promises';
import {test} from 'node:test';
import {vfRuntime} from '../../../platform/browser/runtime.js';
import {createSavedSync} from './saved-sync.js';

test('saved-list synchronization waits for restoration and drops responses from a prior mount', async t => {
  const first = Promise.withResolvers();
  const second = Promise.withResolvers();
  const loads = [first, second];
  const api = vfRuntime.api;
  t.after(() => (vfRuntime.api = api));
  vfRuntime.api = {live: true, loadSaved: () => loads.shift().promise};
  const page = {
    state: {ready: false, customerId: 'guest', saved: []},
    setState(patch) {
      Object.assign(this.state, patch);
    }
  };
  const saved = createSavedSync(page);

  saved.setSaved(['VF-8RD5WN']);
  saved.mount();
  assert.equal(loads.length, 2);
  page.state.ready = true;
  saved.load();
  assert.equal(loads.length, 1);
  assert.equal(saved.loading, true);

  saved.unmount();
  saved.setSaved([]);
  saved.mount();
  first.resolve(['VF-7K2M4Q']);
  await setImmediate();
  assert.deepEqual(page.state.saved, ['VF-8RD5WN']);
  assert.equal(saved.loading, true);

  second.resolve(['VF-3HX9TP']);
  await setImmediate();
  assert.deepEqual(page.state.saved, ['VF-3HX9TP']);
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
  const api = vfRuntime.api;
  t.after(() => (vfRuntime.api = api));
  const track = vfRuntime.track;
  t.after(() => (vfRuntime.track = track));
  vfRuntime.track = {event() {}, item() {}};
  vfRuntime.api = {live: true, loadSaved: () => load.promise, saveItem: write, unsaveItem: write};
  const page = {
    state: {ready: true, customerId: 'guest', lang: 'en', saved: [], announcement: ''},
    setState(patch) {
      Object.assign(this.state, patch);
    }
  };
  const saved = createSavedSync(page);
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
  await succeed(first, null);
  assert.equal(page.state.integrationError, true);
  await succeed(first, true);
  assert.equal(page.state.integrationError, true);
  await succeed(second, true);
  assert.equal(page.state.integrationError, false);
  assert.equal(page.state.announcement, '');

  const earlier = saved.toggle(first);
  const earlierWrite = writes.at(-1);
  await succeed(first, true);
  earlierWrite.reject(new Error('Earlier failure'));
  await earlier;
  assert.equal(page.state.integrationError, false);

  const stillPending = saved.toggle(first);
  const pendingWrite = writes.at(-1);
  await succeed(first, null);
  pendingWrite.reject(new Error('Unresolved failure'));
  await stillPending;
  assert.equal(page.state.integrationError, true);

  load.reject(new Error('Initial load failed'));
  await setImmediate();
  page.setState({announcement: 'Unrelated announcement'});
  await succeed(first, true);
  assert.equal(page.state.integrationError, true);
  assert.equal(page.state.announcement, 'Unrelated announcement');
});
