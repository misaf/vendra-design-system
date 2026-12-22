import assert from 'node:assert/strict';
import test from 'node:test';
import {vfLocationFromInput} from './location.js';

test('reads manual delivery coordinates in Latin and Persian notation', () => {
  assert.deepEqual(vfLocationFromInput({lat: '35.70', lng: '51.40'}), {lat: 35.7, lng: 51.4});
  assert.deepEqual(vfLocationFromInput({lat: '۳۵٫۷۰', lng: '۵۱٫۴۰'}), {lat: 35.7, lng: 51.4});
  assert.deepEqual(vfLocationFromInput({lat: '0', lng: '0'}), {lat: 0, lng: 0});
});

test('rejects incomplete and invalid delivery coordinates', () => {
  assert.equal(vfLocationFromInput({lat: ' ', lng: '51.40'}), null);
  assert.equal(vfLocationFromInput({lat: '35.70', lng: ''}), null);
  assert.equal(vfLocationFromInput({lat: '35.70', lng: 'invalid'}), null);
  assert.equal(vfLocationFromInput({lat: '90.1', lng: '51.40'}), null);
  assert.equal(vfLocationFromInput({lat: '35.70', lng: '-180.1'}), null);
});
