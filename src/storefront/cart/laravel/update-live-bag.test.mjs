import assert from 'node:assert/strict';
import {test} from 'node:test';
import {updateLiveBag} from './update-live-bag.ts';

test('sends an absolute quantity and accepts the updated bag, including removal of its final item', async t => {
  const snapshot = {
    customerId: 7,
    expiresAt: '2026-12-23T12:00:00Z',
    currencyCode: 'IRR',
    bankTransfer: true
  };
  const changed = {
    ...snapshot,
    lines: [{productId: 42, quantity: 3, name: {en: 'Roses'}, unitAmount: 1000}],
    linesAmount: 3000
  };
  const empty = {...snapshot, lines: [], linesAmount: 0};
  const fetch = t.mock.method(globalThis, 'fetch', async (_url, {body}) =>
    Response.json(JSON.parse(body).quantity === 0 ? empty : changed)
  );

  assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'updated', bag: changed});
  assert.deepEqual(await updateLiveBag(7, 42, 0), {kind: 'updated', bag: empty});
  for (const [index, call] of fetch.mock.calls.entries()) {
    const [url, options] = call.arguments;
    assert.ok(url.endsWith('/api/customer-ordering/?action=bag'));
    assert.equal(options.method, 'PUT');
    assert.deepEqual(JSON.parse(options.body), {
      customerId: 7,
      productId: 42,
      quantity: index === 0 ? 3 : 0
    });
  }
});

test('rejects invalid writes and responses from a different customer without returning a replacement bag', async t => {
  const responses = [
    Response.json({code: 'bag'}, {status: 422}),
    new Response(null, {status: 401}),
    Response.json({customerId: 8, lines: []}),
    new Response(null, {status: 502})
  ];
  t.mock.method(globalThis, 'fetch', async () => responses.shift());

  assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'failed', code: 'bagChanged'});
  assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'guest'});
  assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'failed', code: 'failed'});
  assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'failed', code: 'failed'});
});
