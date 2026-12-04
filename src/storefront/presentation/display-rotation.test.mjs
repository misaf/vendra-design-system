import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfCreateDisplay, vfDisplayImageKey} from './display-rotation.js';

function setupDisplay(t, settings = {}) {
  t.mock.timers.enable({apis: ['Date', 'setTimeout', 'setInterval'], now: 0});
  const state = {
    settings: {displayMode: 'counter', ...settings},
    displayIndex: 0,
    pendingIndex: null,
    failedImageKeys: [],
    displayIssue: false
  };
  const display = vfCreateDisplay(
    {getState: () => state, update: patch => Object.assign(state, patch), getLanguage: () => 'en'},
    () => {},
    () => false
  );
  t.after(() => display.dispose());
  return {
    state,
    display,
    nextKey: () => vfDisplayImageKey(display.preloadProducts(state, 'en', false)[0], 'en')
  };
}

test('rotation keeps the current photo until the requested replacement has decoded', t => {
  const {state, display, nextKey} = setupDisplay(t);
  display.step(1);
  assert.equal(state.displayIndex, 0);
  assert.equal(state.pendingIndex, 1);
  display.loaded(nextKey());
  assert.equal(state.displayIndex, 1);

  display.step(1);
  display.failed(nextKey());
  assert.equal(state.displayIndex, 1);
  assert.equal(state.pendingIndex, null);
  assert.equal(state.displayIssue, true);
  assert.deepEqual(display.preloadProducts(state, 'en', false), []);

  display.retry();
  assert.equal(state.displayIndex, 1);
  assert.equal(state.displayIssue, false);
  assert.deepEqual(state.failedImageKeys, []);
});

test('rotation skips a failed photo and replaces a pending request on a reverse gesture', t => {
  const {state, display, nextKey} = setupDisplay(t);
  display.step(1);
  const failedKey = nextKey();
  display.failed(failedKey);
  display.step(1);
  assert.equal(state.pendingIndex, 2);
  const canceledKey = nextKey();
  display.step(-1);
  assert.equal(state.pendingIndex, 5);
  display.loaded(canceledKey);
  assert.equal(state.displayIndex, 0);
  assert.equal(state.pendingIndex, 5);

  display.retry();
  display.loaded(nextKey());
  display.step(1);
  display.loaded(nextKey());
  display.step(1);
  assert.equal(state.pendingIndex, 1);
  assert.equal(nextKey(), failedKey);
});

test('disposing the controller cancels the deadline and ignores late image callbacks', t => {
  const {state, display, nextKey} = setupDisplay(t);
  display.step(1);
  const key = nextKey();
  display.dispose();
  display.loaded(key);
  display.failed(key);
  t.mock.timers.tick(15000);
  assert.equal(state.displayIndex, 0);
  assert.equal(state.pendingIndex, 1);
  assert.equal(state.displayIssue, false);
  assert.deepEqual(state.failedImageKeys, []);
});

test('TV playback pauses for tools and can resume after the controller is mounted again', t => {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {
    configurable: true,
    value: {visibilityState: 'visible'}
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'document', descriptor);
    else delete globalThis.document;
  });
  const {state, display, nextKey} = setupDisplay(t, {displayMode: 'tv', slideSeconds: 15});
  display.mount();
  t.mock.timers.tick(15000);
  assert.equal(state.pendingIndex, 1);
  display.loaded(nextKey());

  state.panel = 'tools';
  display.sync();
  t.mock.timers.tick(45000);
  assert.equal(state.displayIndex, 1);
  assert.equal(state.pendingIndex, null);
  state.panel = null;
  display.sync();
  display.dispose();
  display.sync();
  t.mock.timers.tick(45000);
  assert.equal(state.pendingIndex, null);
  display.mount();
  t.mock.timers.tick(15000);
  assert.equal(state.pendingIndex, 2);
});
