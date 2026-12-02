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
