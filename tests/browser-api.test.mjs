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

test('reads stock pages through the configured catalog origin', async t => {
  const api = vfCreateApi();
  api.setBase('https://store.example.test');
  const pages = {
    '/api/catalog/products?itemsPerPage=200': {
      'hydra:member': [{token: 'VF-AAAAAA', inStock: true, quantity: 3}, {name: 'no token'}],
      'hydra:view': {'hydra:next': '/api/catalog/products?itemsPerPage=200&page=2'}
    },
    '/api/catalog/products?itemsPerPage=200&page=2': {
      member: [{token: 'VF-BBBBBB', inStock: false}],
      view: {next: 'https://api.example.test/api/catalog/products?itemsPerPage=200&page=3'}
    },
    '/api/catalog/products?itemsPerPage=200&page=3': {
      'hydra:member': [{token: 'VF-CCCCCC', quantity: 0}],
      'hydra:view': {'hydra:next': '/api/catalog/products?itemsPerPage=200&page=3'}
    }
  };
  const asked = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const {origin, pathname, search} = new URL(url);
    assert.equal(origin, 'https://store.example.test');
    assert.equal(options.method, 'GET');
    const path = pathname + search;
    asked.push(path);
    return Response.json(pages[path]);
  });
  const stock = await api.loadStock();
  assert.deepEqual(asked, Object.keys(pages));
  assert.deepEqual(stock, {
    'VF-AAAAAA': {inStock: true, quantity: 3},
    'VF-BBBBBB': {inStock: false, quantity: null},
    'VF-CCCCCC': {inStock: true, quantity: 0}
  });
});

test('caps stock pagination and skips requests in demo mode', async t => {
  const {loadStock, setBase} = vfCreateApi();
  setBase('https://store.example.test');
  let pages = 0;
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      member: [],
      view: {next: '/api/catalog/products?page=' + ++pages}
    })
  );
  assert.deepEqual(await loadStock(), {});
  assert.equal(pages, 50);

  setBase('');
  assert.equal(await loadStock(), null);
  assert.equal(pages, 50);
});

function seedSavedItems(t, entries) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const key = 'vendra-saved-map';
  const storage = new Map([[key, JSON.stringify(entries)]]);
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: name => storage.get(name) ?? null,
      setItem: (name, value) => storage.set(name, String(value)),
      removeItem: name => storage.delete(name)
    }
  });
  t.after(() => {
    if (descriptor) Object.defineProperty(globalThis, 'localStorage', descriptor);
    else delete globalThis.localStorage;
  });
  return () => JSON.parse(storage.get(key));
}

test('queues saved-item Undo per product and continues after a failed delete', async t => {
  const {setBase, saveItem, unsaveItem} = vfCreateApi();
  setBase('https://example.test');
  const product = 'VF-8RD5WN';
  const other = 'VF-4CJ6ZB';
  const savedIds = seedSavedItems(t, {[product]: 701, [other]: 702});
  const calls = [];
  const deleting = Promise.withResolvers();
  let failDelete = false;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    const slug = options.body && JSON.parse(options.body).metadata.slug;
    calls.push([options.method, slug || url.split('/').at(-1)]);
    if (options.method === 'DELETE') {
      if (failDelete) throw new Error('Temporary failure');
      await deleting.promise;
      return new Response(null, {status: 204});
    }
    return Response.json({id: slug === other ? 802 : failDelete ? 803 : 801});
  });

  const remove = unsaveItem(product);
  const undo = saveItem(product);
  try {
    await saveItem(other);
    assert.deepEqual(calls, [
      ['DELETE', '701'],
      ['POST', other]
    ]);
  } finally {
    deleting.resolve();
  }
  await Promise.all([remove, undo]);
  assert.deepEqual(calls.at(-1), ['POST', product]);
  assert.deepEqual(savedIds(), {[product]: 801, [other]: 802});

  failDelete = true;
  const failed = unsaveItem(product);
  const retry = saveItem(product);
  await assert.rejects(failed, /Temporary failure/);
  await retry;
  assert.equal(savedIds()[product], 803);
});

test('queued saved-item writes recheck the active API base', async t => {
  const {setBase, saveItem, unsaveItem, loadSaved} = vfCreateApi();
  const product = 'VF-8RD5WN';
  seedSavedItems(t, {[product]: 701});
  const calls = [];
  const deleting = Promise.withResolvers();
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    calls.push([options.method, url]);
    if (options.method === 'DELETE') {
      await deleting.promise;
      return new Response(null, {status: 204});
    }
    return Response.json({id: 802});
  });

  setBase('https://example.test');
  const removing = unsaveItem(product);
  const undo = saveItem(product);
  await new Promise(resolve => setImmediate(resolve));
  setBase('');
  deleting.resolve();
  await removing;
  assert.equal(await undo, null);
  assert.equal(await loadSaved(), null);
  assert.deepEqual(calls, [['DELETE', 'https://example.test/api/customers/saved-items/701']]);

  setBase('https://example.test');
  assert.equal((await saveItem(product)).id, 802);
  assert.deepEqual(calls.at(-1), ['POST', 'https://example.test/api/customers/saved-items']);
});
