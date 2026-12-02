import assert from 'node:assert/strict';
import {test} from 'node:test';
import {storeFeatures} from './store-features.js';

test('store features enable listed flags and ignore unknown IDs', () => {
  assert.deepEqual(storeFeatures(['journal', 'paypal']), {
    promoCodes: false,
    sameDay: false,
    weddings: false,
    journal: true,
    reminders: false,
    newsletter: false
  });
});
