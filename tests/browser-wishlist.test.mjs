import assert from 'node:assert/strict';
import test from 'node:test';
import {handleBrowserWishlist} from '../src/storefront/customer/laravel/browser-wishlist.ts';

const origin = 'https://store.example.test';
const base = 'https://backend.example.test/deployment';
const session = 'a'.repeat(64);
const expiresAt = new Date(Date.now() + 60_000).toISOString();
const item = {id: 456, sellableId: 123};
const customerId = 42;
const service = {
  origin,
  client: {
    restore: async id => {
      assert.equal(id, session);
      return {
        customer: {id: customerId, email: 'private@example.test'},
        expiresAt,
        accessToken: 'server-bearer'
      };
    }
  }
};

function request(method, body, requestOrigin = origin) {
  return new Request(origin + '/api/customer-wishlist/', {
    method,
    headers: {Origin: requestOrigin, 'Content-Type': 'application/json'},
    body: body === undefined ? undefined : JSON.stringify(body)
  });
}

test('reads only the default list and does not expose customer email, bearer credentials or wishlist metadata', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(url.origin + url.pathname, base + '/api/customers/wishlists');
    assert.equal(init.headers.get('Origin'), origin);
    assert.equal(init.headers.get('Authorization'), 'Bearer server-bearer');
    assert.equal(init.credentials, 'omit');
    return Response.json({
      member: [
        {isDefault: false, items: [{sellableType: 'product', id: 11, sellableId: 22}]},
        {isDefault: true, items: [{...item, sellableType: 'product', metadata: {private: true}}]}
      ]
    });
  });
  const result = await handleBrowserWishlist(
    request('GET'),
    session,
    service,
    base,
    async items => {
      assert.deepEqual(items, [item]);
      return {123: {name: 'Fresh roses'}};
    }
  );

  assert.equal(upstream.mock.callCount(), 1);
  assert.equal(result.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(await result.json(), {
    customerId,
    expiresAt,
    items: [item],
    products: {123: {name: 'Fresh roses'}}
  });
});

test('rejects unauthenticated reads and writes from a different origin or stale customer', async t => {
  const upstream = t.mock.method(globalThis, 'fetch', () =>
    assert.fail('Unexpected upstream request')
  );
  const body = {customerId, productId: 123};
  assert.equal(
    (await handleBrowserWishlist(request('GET'), session, null, '', undefined)).status,
    404
  );
  assert.equal((await handleBrowserWishlist(request('GET'), undefined, service, base)).status, 401);
  assert.equal(
    (
      await handleBrowserWishlist(
        request('POST', body, 'https://other.example.test'),
        session,
        service,
        base
      )
    ).status,
    403
  );
  assert.equal(
    (await handleBrowserWishlist(request('POST', {...body, customerId: 7}), session, service, base))
      .status,
    409
  );
  assert.equal(
    (
      await handleBrowserWishlist(
        request('POST', {...body, productId: 'DEMO-PRODUCT'}),
        session,
        service,
        base
      )
    ).status,
    422
  );
  assert.equal(upstream.mock.callCount(), 0);
});

test('saves a live product ID and deletes the nested saved item ID with the restored credential', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, init) => {
    assert.equal(init.headers.get('Authorization'), 'Bearer server-bearer');
    assert.equal(init.headers.get('Origin'), origin);
    calls.push([init.method, url.href, init.body ? JSON.parse(init.body) : null]);
    return init.method === 'POST'
      ? Response.json({items: [{...item, sellableType: 'product'}]})
      : new Response(null, {status: 204});
  });
  const saved = await handleBrowserWishlist(
    request('POST', {customerId, productId: 123}),
    session,
    service,
    base
  );
  assert.equal(saved.status, 200);
  assert.deepEqual(await saved.json(), item);
  const removed = await handleBrowserWishlist(
    request('DELETE', {customerId, savedItemId: 456}),
    session,
    service,
    base
  );
  assert.equal(removed.status, 204);
  assert.deepEqual(calls, [
    ['POST', base + '/api/customers/saved-items', {sellableType: 'product', sellableId: 123}],
    ['DELETE', base + '/api/customers/saved-items/456', null]
  ]);
});

test('distinguishes an empty list from a Laravel outage', async t => {
  const fetch = t.mock.method(globalThis, 'fetch', async () => Response.json({member: []}));
  const empty = await handleBrowserWishlist(request('GET'), session, service, base);
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), {customerId, expiresAt, items: []});
  fetch.mock.mockImplementation(async () => new Response(null, {status: 503}));
  const unavailable = await handleBrowserWishlist(request('GET'), session, service, base);
  assert.equal(unavailable.status, 502);
  assert.equal(await unavailable.text(), '');
  fetch.mock.mockImplementation(async () => Response.json({unexpected: []}));
  const malformed = await handleBrowserWishlist(request('GET'), session, service, base);
  assert.equal(malformed.status, 502);
});
