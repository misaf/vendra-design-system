import assert from 'node:assert/strict';
import {test} from 'node:test';
import {handleBrowserOrdering} from './browser-ordering.ts';

const origin = 'https://flowers.example.test';
const backend = 'https://api.example.test';
const cookie = 'a'.repeat(64);
const key = '248a8ebb-7382-4602-b630-695892df118d';
const service = {
  origin,
  client: {
    async restore(id) {
      assert.equal(id, cookie);
      return {
        customer: {id: 42, email: 'private@example.test'},
        accessToken: 'server-only-token',
        expiresAt: '2099-12-24T11:00:00Z'
      };
    }
  }
};

function place(body, browserOrigin = origin) {
  return new Request(origin + '/api/customer-ordering/?action=place', {
    method: 'POST',
    headers: {
      Origin: browserOrigin,
      'Content-Type': 'application/json',
      'Idempotency-Key': key
    },
    body: JSON.stringify(body)
  });
}

test('returns only the current authenticated bag quantity and session expiry', async () => {
  const request = new Request(origin + '/api/customer-ordering/?action=bag-count');
  const never = () => assert.fail('Unexpected Laravel request');
  assert.equal(
    (await handleBrowserOrdering(request, undefined, service, backend, never)).status,
    401
  );
  const response = await handleBrowserOrdering(
    request,
    cookie,
    service,
    backend,
    async (url, init) => {
      assert.equal(url.href, backend + '/api/storefront/bag');
      assert.equal(init.method, 'GET');
      assert.equal(init.headers.get('Authorization'), 'Bearer server-only-token');
      return Response.json({
        lines: [{quantity: 2, name: {en: 'Private product'}}, {quantity: 3}],
        linesAmount: 1200
      });
    }
  );
  assert.equal(response.status, 200);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  assert.deepEqual(await response.json(), {count: 5, expiresAt: '2099-12-24T11:00:00Z'});
  const empty = await handleBrowserOrdering(request, cookie, service, backend, async () =>
    Response.json({lines: []})
  );
  assert.deepEqual(await empty.json(), {count: 0, expiresAt: '2099-12-24T11:00:00Z'});
  const invalid = await handleBrowserOrdering(request, cookie, service, backend, async () =>
    Response.json({lines: [{quantity: '3'}]})
  );
  assert.equal(invalid.status, 502);
});

test('rejects guests, other origins and writes from a switched customer before contacting Laravel', async () => {
  const never = () => assert.fail('Unexpected Laravel request');
  assert.equal(
    (await handleBrowserOrdering(place({}), undefined, service, backend, never)).status,
    401
  );
  assert.equal(
    (
      await handleBrowserOrdering(
        place({}, 'https://sibling.example.test'),
        cookie,
        service,
        backend,
        never
      )
    ).status,
    403
  );
  assert.equal(
    (await handleBrowserOrdering(place({customerId: 43}), cookie, service, backend, never)).status,
    401
  );
  assert.equal(
    (await handleBrowserOrdering(place({customerId: 42}), cookie, null, '', never)).status,
    404
  );
});

test('passes the encrypted review and retry key unchanged and requires a real Laravel 201', async () => {
  const receipt = {id: 7, number: 'ORDER-7', currencyCode: 'USD', totalAmount: 11100};
  const verified = status => async (url, init) => {
    assert.equal(url.href, backend + '/api/storefront/checkout');
    assert.equal(init.headers.get('Origin'), origin);
    assert.equal(init.headers.get('Authorization'), 'Bearer server-only-token');
    assert.equal(init.headers.get('Idempotency-Key'), key);
    assert.equal(init.body, '{"review":"opaque"}');
    return Response.json({order: receipt}, {status});
  };

  const incoming = () => place({customerId: 42, review: 'opaque'});
  assert.equal(
    (await handleBrowserOrdering(incoming(), cookie, service, backend, verified(200))).status,
    502
  );
  const response = await handleBrowserOrdering(incoming(), cookie, service, backend, verified(201));
  assert.equal(response.status, 201);
  assert.equal(response.headers.get('Cache-Control'), 'private, no-store');
  const data = await response.json();
  assert.deepEqual(data.order, receipt);
  assert.doesNotMatch(JSON.stringify(data), /private@example|server-only/);
});

test('distinguishes a server refusal from an unknown checkout outcome', async () => {
  const request = () => place({customerId: 42, review: 'opaque'});
  const refusal = await handleBrowserOrdering(request(), cookie, service, backend, async () =>
    Response.json({violations: [{propertyPath: 'review', message: 'Internal text'}]}, {status: 422})
  );
  assert.equal(refusal.status, 422);
  assert.deepEqual(await refusal.json(), {code: 'review'});
  for (const code of ['bag', 'delivery', 'gateway', 'review']) {
    const direct = await handleBrowserOrdering(request(), cookie, service, backend, async () =>
      Response.json({code}, {status: 422})
    );
    assert.equal(direct.status, 422);
    assert.deepEqual(await direct.json(), {code});
  }
  const unknown = await handleBrowserOrdering(request(), cookie, service, backend, async () =>
    Response.json({code: 'private-internal-diagnostic'}, {status: 422})
  );
  assert.deepEqual(await unknown.json(), {code: 'invalid'});
  const uncertain = await handleBrowserOrdering(request(), cookie, service, backend, async () => {
    throw new Error('Connection interrupted after submit');
  });
  assert.equal(uncertain.status, 502);
});

test('maps Laravel bag mutation validation failures to a bag refusal', async () => {
  const request = new Request(origin + '/api/customer-ordering/?action=bag', {
    method: 'PUT',
    headers: {Origin: origin, 'Content-Type': 'application/json'},
    body: JSON.stringify({customerId: 42, productId: 71, quantity: 3})
  });
  const result = await handleBrowserOrdering(request, cookie, service, backend, async () =>
    Response.json({message: 'Invalid', errors: {productId: ['Unavailable']}}, {status: 422})
  );
  assert.equal(result.status, 422);
  assert.deepEqual(await result.json(), {code: 'bag'});
});
