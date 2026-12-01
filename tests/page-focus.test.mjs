import assert from 'node:assert/strict';
import {test} from 'node:test';
import {VF_NAV} from '../src/platform/browser/page-focus.js';

test('delayed heading focus respects newly focused fields and recovery actions', t => {
  t.mock.timers.enable({apis: ['setTimeout']});
  const heading = {
    hasAttribute: () => true,
    focus() {}
  };
  const focusHeading = t.mock.method(heading, 'focus');
  const browserDocument = {
    activeElement: null,
    querySelector: selector => (selector === 'main h1' ? heading : null)
  };
  const original = Object.getOwnPropertyDescriptor(globalThis, 'document');
  Object.defineProperty(globalThis, 'document', {value: browserDocument, configurable: true});
  t.after(() => {
    if (original) Object.defineProperty(globalThis, 'document', original);
    else delete globalThis.document;
  });

  const elementInMain = (field, keepFocus) => ({
    closest: selector =>
      selector === 'main' || (selector === '[data-vf-keep-focus]' && keepFocus) ? {} : null,
    matches: selector => selector === 'input, select, textarea' && field
  });
  const field = elementInMain(true, false);
  const recoveryAction = elementInMain(false, true);

  for (const activeElement of [field, recoveryAction]) {
    browserDocument.activeElement = null;
    VF_NAV.focusHeading({preserveFocus: true});
    browserDocument.activeElement = activeElement;
    t.mock.timers.tick(30);
    assert.equal(focusHeading.mock.callCount(), 0);
  }

  browserDocument.activeElement = elementInMain(false, false);
  VF_NAV.focusHeading({preserveFocus: true});
  t.mock.timers.tick(30);
  assert.equal(focusHeading.mock.callCount(), 1, 'ordinary navigation still focuses the heading');

  browserDocument.activeElement = field;
  VF_NAV.focusHeading();
  t.mock.timers.tick(30);
  assert.equal(focusHeading.mock.callCount(), 2, 'the skip link can explicitly move focus');
});
