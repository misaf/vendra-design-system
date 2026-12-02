import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfDisplayProducts} from './display-rotation.js';

function displayIds(settings) {
  return vfDisplayProducts({settings}).map(product => product.id);
}

test('selected display collections preserve order and ignore unknown design codes', () => {
  assert.deepEqual(
    displayIds({displayCollection: 'selected', displayIds: ['VF-8RD5WN', 'unknown', 'VF-7K2M4Q']}),
    ['VF-8RD5WN', 'VF-7K2M4Q']
  );
  assert.deepEqual(displayIds({displayCollection: 'selected', displayIds: ['unknown']}), []);
});

test('category display collections select matching designs and can require ready stock', () => {
  const settings = {displayCollection: 'category', displayCategory: 'boxes'};
  assert.deepEqual(displayIds(settings), ['VF-7K2M4Q', 'VF-4CJ6ZB']);
  assert.deepEqual(displayIds({...settings, readyOnly: true}), ['VF-4CJ6ZB']);
});

test('sold-out designs can be shown with a caption and are excluded from photo-only displays', () => {
  const settings = {displayCollection: 'selected', displayIds: ['VF-6MT3VY'], captionMode: 'code'};
  assert.deepEqual(displayIds(settings), ['VF-6MT3VY']);
  assert.deepEqual(displayIds({...settings, captionMode: 'photo'}), []);
  assert.deepEqual(displayIds({...settings, hideSoldOut: true}), []);
});
