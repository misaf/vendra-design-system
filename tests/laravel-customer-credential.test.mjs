import assert from 'node:assert/strict';
import test from 'node:test';
import {issueCustomerCredential} from '../src/platform/server/laravel/customer-credential.ts';

const credential = {email: 'shopper@example.test', password: 'fixture password '};
const serviceSecret = 'a'.repeat(64);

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

test('issues a credential against the configured Laravel backend over HTTPS', async t => {
  deployment(t);
  const token = {accessToken: '12|fake-token', expiresAt: '2027-01-01T10:00:00+00:00'};
  const result = await issueCustomerCredential(credential, async (url, request) => {
    assert.equal(String(url), 'https://api.example.test/store/api/customers/session');
    assert.equal(request.method, 'POST');
    assert.equal(request.headers.get('Origin'), 'https://flowers.example.test');
    assert.equal(request.headers.get('Authorization'), 'Bearer ' + serviceSecret);
    assert.deepEqual(JSON.parse(request.body), credential);
    assert.equal(request.cache, 'no-store');
    assert.equal(request.credentials, 'omit');
    assert.equal(request.redirect, 'error');
    return Response.json(token, {status: 201});
  });
  assert.deepEqual(result, token);
});

test('rejects missing secrets and insecure deployment URLs before sending a request', async t => {
  deployment(t);
  const fetchApi = async () => assert.fail('issuer must not send credentials');
  delete process.env.VF_BFF_SECRET;
  await assert.rejects(issueCustomerCredential(credential, fetchApi), /configuration/);
  process.env.VF_BFF_SECRET = serviceSecret;
  process.env.VF_API_BASE = 'http://api.example.test';
  await assert.rejects(issueCustomerCredential(credential, fetchApi), /requires HTTPS/);
});

test('rejects Laravel errors and malformed or unexpected success responses', async t => {
  deployment(t);
  for (const status of [401, 429]) {
    await assert.rejects(
      issueCustomerCredential(credential, async () => Response.json({}, {status})),
      {name: 'VendraApiError', status}
    );
  }
  for (const status of [200, 201]) {
    await assert.rejects(
      issueCustomerCredential(credential, async () => Response.json({}, {status})),
      {name: 'VendraApiError', kind: 'invalid-response'}
    );
  }
});
