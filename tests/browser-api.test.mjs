import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfCreateApi} from '../src/platform/browser/integrations/api.js';

test('communications methods follow the active API base', async t => {
  const {inquiry, newsletter, setBase} = vfCreateApi();
  const email = 'shirin@example.test';
  const body = {name: 'Shirin', message: 'Hello'};
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent.push({url, body: JSON.parse(options.body), key: options.headers['Idempotency-Key']});
    return new Response(null, {status: 204});
  });
  setBase('');
  assert.deepEqual(await Promise.all([inquiry(body), newsletter(email)]), [null, null]);
  assert.deepEqual(sent, []);
  setBase('https://example.test/');
  await newsletter(email);
  await inquiry(body);
  assert.deepEqual(sent[0], {
    url: 'https://example.test/api/marketing/newsletter-subscriptions',
    body: {email, name: null},
    key: undefined
  });
  assert.equal(sent[1].url, 'https://example.test/api/support/inquiries');
  assert.deepEqual(sent[1].body, body);
  assert.ok(sent[1].key);
});

test('payment lookup and retry follow the active API base', async t => {
  const {checkout, orderPayment, payAgain, setBase} = vfCreateApi();
  let fetchResponse = () => assert.fail('Unexpected checkout request');
  const fetch = t.mock.method(globalThis, 'fetch', (...args) => fetchResponse(...args));
  const number = 'VN-1/2';
  const order = {cartToken: 'CART-1'};
  const demoCalls = async () => {
    const calls = fetch.mock.callCount();
    assert.deepEqual(await Promise.all([checkout(order), orderPayment(number), payAgain(number)]), [
      null,
      null,
      null
    ]);
    assert.equal(fetch.mock.callCount(), calls);
  };
  setBase('');
  await demoCalls();
  setBase('https://example.test');
  assert.equal(await orderPayment(''), null);
  assert.equal(await payAgain(''), null);
  assert.equal(fetch.mock.callCount(), 0);
  let result = {
    'hydra:member': [
      {number: 'OTHER', paymentStatus: 'paid'},
      {number, paymentStatus: 'unconfirmed', paymentTrackingCode: 'BANK-1', paidAmount: 120}
    ]
  };
  fetchResponse = async (url, options) => {
    assert.equal(url, 'https://example.test/api/sales/orders?number=VN-1%2F2');
    assert.equal(options.method, 'GET');
    return Response.json(result);
  };
  const {status, reference, amount} = await orderPayment(number);
  assert.equal(status, 'pending');
  assert.equal(reference, 'BANK-1');
  assert.equal(amount, 120);

  result = {number, paymentStatus: 'paid'};
  assert.equal((await orderPayment(number)).status, 'paid');
  result = {data: [{number: 'OTHER', paymentStatus: 'paid'}]};
  assert.equal(await orderPayment(number), null);

  fetchResponse = async (url, options) => {
    assert.equal(url, 'https://example.test/api/sales/payments');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {orderNumber: number});
    return Response.json({payment: {url: 'https://bank.example.test/pay?token=123'}});
  };
  const redirect = await payAgain(number);
  assert.equal(redirect.url, 'https://bank.example.test/pay');
  assert.equal(redirect.fields.token, '123');

  setBase('');
  await demoCalls();
});
