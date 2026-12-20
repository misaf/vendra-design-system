import assert from 'node:assert/strict';
import test from 'node:test';
import {createCustomerSessionClient} from '../src/platform/server/laravel/customer-session.ts';

const credential = {email: 'shopper@example.test', password: 'fixture password '};
const serviceSecret = 'a'.repeat(64);
const sessionId = 'c'.repeat(64);
const expiresAt = '2027-01-01T10:00:00+00:00';

function deployment(t) {
  const config = {
    VF_API_BASE: 'https://api.example.test/store',
    VF_ORIGIN: 'https://flowers.example.test',
    VF_BFF_SECRET: serviceSecret
  };
  for (const [key, value] of Object.entries(config)) {
    const original = process.env[key];
    t.after(() => {
      if (original === undefined) delete process.env[key];
      else process.env[key] = original;
    });
    process.env[key] = value;
  }
}

test('creates an opaque session through the configured Laravel backend', async t => {
  deployment(t);
  const client = createCustomerSessionClient(async (url, request) => {
    assert.equal(String(url), 'https://api.example.test/store/api/customers/session');
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('Origin'), 'https://flowers.example.test');
    assert.equal(request.headers.get('Authorization'), 'Bearer ' + serviceSecret);
    assert.deepEqual(JSON.parse(request.body), credential);
    assert.equal(request.cache, 'no-store');
    assert.equal(request.credentials, 'omit');
    assert.equal(request.redirect, 'error');
    return Response.json({sessionId, expiresAt}, {status: 201});
  });
  assert.deepEqual(await client.create(credential), {sessionId, expiresAt});
});

test('a fresh storefront client restores and revokes sessions using only the opaque ID', async t => {
  deployment(t);
  const restored = {
    accessToken: '12|fake-token',
    expiresAt,
    customer: {id: 42, email: credential.email}
  };
  const newStorefront = () =>
    createCustomerSessionClient(async (url, request) => {
      assert.deepEqual(JSON.parse(request.body), {sessionId});
      assert.equal(request.headers.get('Authorization'), 'Bearer ' + serviceSecret);
      assert.equal(request.cache, 'no-store');
      if (request.method === 'POST') {
        assert.equal(new URL(url).pathname, '/store/api/customers/session/restore');
        return Response.json(restored);
      }
      assert.equal(request.method, 'DELETE');
      assert.equal(new URL(url).pathname, '/store/api/customers/session/bff');
      return new Response(null, {status: 204});
    });

  assert.deepEqual(await newStorefront().restore(sessionId), restored);
  await newStorefront().revoke(sessionId);
});

test('rejects missing secrets and insecure deployment URLs before sending a request', t => {
  deployment(t);
  const fetchApi = async () => assert.fail('issuer must not send credentials');
  delete process.env.VF_BFF_SECRET;
  assert.throws(() => createCustomerSessionClient(fetchApi), /configuration/);
  process.env.VF_BFF_SECRET = serviceSecret;
  process.env.VF_API_BASE = 'http://api.example.test';
  assert.throws(() => createCustomerSessionClient(fetchApi), /HTTPS deployment URLs/);
});

test('rejects Laravel errors and malformed or unexpected success responses', async t => {
  deployment(t);
  for (const status of [401, 429]) {
    const client = createCustomerSessionClient(async () => Response.json({}, {status}));
    await assert.rejects(client.create(credential), {name: 'VendraApiError', status});
  }
  for (const status of [200, 201]) {
    const client = createCustomerSessionClient(async () => Response.json({}, {status}));
    await assert.rejects(client.create(credential), {
      name: 'VendraApiError',
      kind: 'invalid-response'
    });
  }
  const rejected = createCustomerSessionClient(async () => Response.json({}, {status: 401}));
  await assert.rejects(rejected.restore(sessionId), {name: 'VendraApiError', status: 401});
  await assert.rejects(rejected.restore('invalid-id'), /Invalid storefront session ID/);
});
