import assert from 'node:assert/strict';
import {test} from 'node:test';
import {decodeReview} from './ordering-client.ts';

const valid = {
  customerId: 7,
  expiresAt: new Date(Date.now() + 60000).toISOString(),
  lines: [{productId: 71, quantity: 2, name: {en: 'Roses'}, unitAmount: 1000}],
  currencyCode: 'IRT',
  linesAmount: 2000,
  deliveryAmount: 500,
  totalAmount: 2500,
  review: 'opaque review',
  key: '12345678-1234-1234-1234-123456789abc',
  paymentName: {en: 'Bank transfer'}
};
test('decode authoritative review totals and reject invalid or foreign responses', () => {
  assert.equal(decodeReview(valid, 7).totalAmount, 2500);
  assert.equal(decodeReview(valid, 8), null);
  for (const changes of [
    {expiresAt: '2000-01-01'},
    {key: 'invalid'},
    {review: ''},
    {totalAmount: 2501},
    {deliveryAmount: -1},
    {linesAmount: 1999},
    {lines: []},
    {lines: [{...valid.lines[0], unitAmount: null}], linesAmount: 0, totalAmount: 500}
  ])
    assert.equal(decodeReview({...valid, ...changes}, 7), null);
});
