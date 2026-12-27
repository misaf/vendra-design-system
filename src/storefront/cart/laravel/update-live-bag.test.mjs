import assert from 'node:assert/strict';
import {test} from 'node:test';
import {readLiveBag, writeLiveBag} from './live-bag.ts';
import {updateLiveBag} from './update-live-bag.ts';

test('reads the bag with a cancellation signal and sends an additive product write', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({customerId: 7}));
  const {signal} = new AbortController();
  const addition = {customerId: 7, productId: 42, quantity: 1, add: true};

  assert.equal((await readLiveBag(signal)).status, 200);
  assert.equal((await writeLiveBag(addition)).status, 200);
  const [[readUrl, read], [writeUrl, write]] = fetch.mock.calls.map(call => call.arguments);
  assert.match(readUrl, /\/api\/customer-ordering\/\?action=bag$/);
  assert.equal(writeUrl, readUrl);
  assert.equal(read.method, 'GET');
  assert.equal(read.signal, signal);
  assert.equal(read.body, undefined);
  assert.equal(write.method, 'PUT');
  assert.equal(new Headers(write.headers).get('Content-Type'), 'application/json');
  assert.deepEqual(JSON.parse(write.body), addition);
});

test('sends an absolute quantity and accepts the updated bag, including removal of its final item', async t => {
  const snapshot = {
    customerId: 7,
    expiresAt: new Date(Date.now() + 60000).toISOString(),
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

test('rejects a malformed or mismatched server-confirmed quantity response', async t => {
  const valid = {
    customerId: 7,
    expiresAt: new Date(Date.now() + 60000).toISOString(),
    currencyCode: 'IRT',
    bankTransfer: true,
    lines: [{productId: 42, quantity: 2, name: {en: 'Roses'}, unitAmount: 1000}],
    linesAmount: 2000
  };
  const responses = [
    valid,
    {...valid, linesAmount: 3000},
    {...valid, expiresAt: '2000-01-01'},
    {...valid, lines: [{...valid.lines[0], quantity: 3}], linesAmount: 3000}
  ];
  t.mock.method(globalThis, 'fetch', async () => Response.json(responses.shift()));
  for (let i = 0; i < 3; i++)
    assert.deepEqual(await updateLiveBag(7, 42, 3), {kind: 'failed', code: 'failed'});
  assert.equal((await updateLiveBag(7, 42, 3)).kind, 'updated');
});
