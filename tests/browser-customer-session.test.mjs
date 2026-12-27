import assert from 'node:assert/strict';
import test from 'node:test';
import {
  handleBrowserCustomerSession,
  restoreBrowserCustomer
} from '../src/platform/server/browser-customer-session.ts';
import {VendraApiError} from '../src/platform/server/laravel/errors.mjs';

const origin = 'https://store.example.test';
const oldId = 'a'.repeat(64);
const newId = 'b'.repeat(64);
const expiresAt = new Date(Date.now() + 3_600_000).toISOString();
const input = {email: 'shopper@example.test', password: ' test password '};

function request(method, headers = {}, body) {
  return new Request(origin + '/api/customer-session/', {method, headers, body});
}

test('rotates the cookie and revokes the old session on successful sign-in', async () => {
  const calls = [];
  const response = await handleBrowserCustomerSession(
    request('POST', {Origin: origin, 'Content-Type': 'application/json'}, JSON.stringify(input)),
    oldId,
    {
      origin,
      client: {
        create: async credentials => {
          assert.deepEqual(credentials, input);
          calls.push('create');
          return {sessionId: newId, expiresAt};
        },
        revoke: async id => calls.push(id)
      }
    }
  );

  assert.deepEqual(calls, ['create', oldId]);
  assert.equal(response.status, 204);
  assert.equal(response.headers.get('cache-control'), 'private, no-store');
  assert.equal(
    response.headers.get('set-cookie'),
    '__Host-vendra-customer-session=' +
      newId +
      '; Expires=' +
      new Date(expiresAt).toUTCString() +
      '; Path=/; Secure; HttpOnly; SameSite=Lax'
  );
  assert.equal(await response.text(), '');
});

test('rejects missing and foreign origins, including sibling domains and form submissions', async () => {
  const service = {origin, client: {}};
  for (const method of ['POST', 'DELETE']) {
    for (const headers of [{}, {Origin: 'null'}, {Origin: 'https://sibling.example.test'}]) {
      const result = await handleBrowserCustomerSession(request(method, headers), oldId, service);
      assert.equal(result.status, 403);
      assert.equal(result.headers.has('set-cookie'), false);
    }
  }
  const form = request(
    'POST',
    {Origin: origin, 'Content-Type': 'application/x-www-form-urlencoded'},
    'email=test'
  );
  assert.equal((await handleBrowserCustomerSession(form, oldId, service)).status, 415);
});

test('restores SSR identity without returning the bearer credential and clears rejected cookies', async () => {
  const customer = {id: 42, email: input.email};
  const restore = async () => ({customer, expiresAt, accessToken: 'private-bearer'});
  assert.deepEqual(await restoreBrowserCustomer(oldId, {restore}), {kind: 'customer', customer});

  const service = {
    origin,
    client: {
      restore: async () => {
        throw new VendraApiError('unauthorized', 401);
      }
    }
  };
  const response = await handleBrowserCustomerSession(request('GET'), oldId, service);
  assert.equal(response.status, 204);
  assert.match(response.headers.get('set-cookie'), /Max-Age=0/);
});

test('sign-out revokes before clearing and preserves the cookie while revocation is unavailable', async () => {
  const revoked = [];
  for (const fail of [true, false]) {
    const service = {
      origin,
      client: {
        revoke: async id => {
          if (fail) throw new VendraApiError('timeout');
          revoked.push(id);
        }
      }
    };
    const response = await handleBrowserCustomerSession(
      request('DELETE', {Origin: origin}),
      oldId,
      service
    );
    assert.equal(response.status, fail ? 502 : 204);
    assert.equal(response.headers.has('set-cookie'), !fail);
  }
  assert.deepEqual(revoked, [oldId]);
});

test('identity reads project only the current customer and expiration and reject foreign origins', async () => {
  const service = {
    origin,
    client: {
      restore: async () => ({
        customer: {id: 42, email: input.email},
        expiresAt,
        accessToken: 'private-bearer'
      })
    }
  };
  const url = origin + '/api/customer-session/?identity=1';
  const reply = await handleBrowserCustomerSession(new Request(url), oldId, service);
  assert.equal(reply.status, 200);
  assert.equal(reply.headers.get('cache-control'), 'private, no-store');
  assert.deepEqual(await reply.json(), {id: 42, email: input.email, expiresAt});
  assert.equal(
    (
      await handleBrowserCustomerSession(
        new Request(url, {headers: {Origin: 'https://other.example.test'}}),
        oldId,
        service
      )
    ).status,
    403
  );
  assert.equal(
    (
      await handleBrowserCustomerSession(
        new Request(url, {headers: {'Sec-Fetch-Site': 'cross-site'}}),
        oldId,
        service
      )
    ).status,
    403
  );
  assert.equal(
    (await handleBrowserCustomerSession(new Request(url), undefined, service)).status,
    401
  );
  const expired = {
    origin,
    client: {
      restore: async () => ({
        customer: {id: 42, email: input.email},
        expiresAt: '2000-01-01T00:00:00Z',
        accessToken: 'private-bearer'
      })
    }
  };
  const rejected = await handleBrowserCustomerSession(new Request(url), oldId, expired);
  assert.equal(rejected.status, 401);
  assert.match(rejected.headers.get('set-cookie'), /Max-Age=0/);
});

test('identity-scoped sign-out rejects a stale customer before revoking the current session', async () => {
  const revoked = [];
  const service = {
    origin,
    client: {
      restore: async () => ({
        customer: {id: 42, email: input.email},
        expiresAt,
        accessToken: 'private-bearer'
      }),
      revoke: async id => revoked.push(id)
    }
  };
  const signOut = customerId =>
    request(
      'DELETE',
      {Origin: origin, 'Content-Type': 'application/json'},
      JSON.stringify({customerId})
    );
  const stale = await handleBrowserCustomerSession(signOut(43), oldId, service);
  assert.equal(stale.status, 409);
  assert.equal(stale.headers.has('set-cookie'), false);
  assert.deepEqual(revoked, []);
  assert.equal((await handleBrowserCustomerSession(signOut(0), oldId, service)).status, 422);
  assert.equal(
    (
      await handleBrowserCustomerSession(
        request('DELETE', {Origin: origin, 'Content-Type': 'text/plain'}, 'customerId=43'),
        oldId,
        service
      )
    ).status,
    415
  );
  assert.deepEqual(revoked, []);
  const accepted = await handleBrowserCustomerSession(signOut(42), oldId, service);
  assert.equal(accepted.status, 204);
  assert.match(accepted.headers.get('set-cookie'), /Max-Age=0/);
  assert.deepEqual(revoked, [oldId]);
});
