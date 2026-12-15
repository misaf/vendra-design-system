import assert from 'node:assert/strict';
import {test} from 'node:test';
import {vfCreateApi} from '../src/platform/browser/integrations/api.js';

test('communications methods follow the active API base', async t => {
  const {inquiry, newsletter, setBase} = vfCreateApi();
  const email = 'shirin@example.test';
  const body = {name: 'Shirin', message: 'Hello'};
  const sent = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    sent.push({origin: new URL(url).origin, key: options.headers['Idempotency-Key']});
    return new Response(null, {status: 204});
  });
  setBase('');
  assert.deepEqual(await Promise.all([inquiry(body), newsletter(email)]), [null, null]);
  assert.deepEqual(sent, []);
  setBase('https://example.test/');
  await newsletter(email);
  await inquiry(body);
  assert.deepEqual(
    sent.map(request => request.origin),
    ['https://example.test', 'https://example.test']
  );
  assert.equal(sent[0].key, undefined);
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

function mockStorage(t, entries = {}) {
  const descriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = new Map(Object.entries(entries));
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
  return storage;
}

function seedSavedItems(t, entries) {
  const key = 'vendra-saved-item-ids';
  const storage = mockStorage(t, {[key]: JSON.stringify(entries)});
  return () => JSON.parse(storage.get(key));
}

test('communications keep the page locale until the customer has a saved preference', t => {
  let pageLocale = 'pt-BR';
  const browser = {window: {}, document: {documentElement: {getAttribute: () => pageLocale}}};
  for (const [name, value] of Object.entries(browser)) {
    const original = Object.getOwnPropertyDescriptor(globalThis, name);
    Object.defineProperty(globalThis, name, {value, configurable: true});
    t.after(() => {
      if (original) Object.defineProperty(globalThis, name, original);
      else delete globalThis[name];
    });
  }
  const storage = mockStorage(t);
  const {preferredLocale} = vfCreateApi();
  assert.equal(preferredLocale(), 'pt-BR');

  const phone = '09120000000';
  storage.set('vf-account-phone', phone);
  assert.equal(preferredLocale(), 'pt-BR');
  storage.set(
    'vf-account:' + phone,
    JSON.stringify({profile: {locale: 'pt-PT'}, addresses: [], reminders: []})
  );
  assert.equal(preferredLocale(), 'pt-PT');

  storage.delete('vf-account-phone');
  pageLocale = null;
  assert.equal(preferredLocale(), 'en');
});

test('checkout reuses a stored key after timeout and failed responses', async t => {
  const storage = mockStorage(t);
  const api = vfCreateApi();
  api.setBase('https://example.test');
  t.mock.timers.enable({apis: ['setTimeout']});
  const order = {cartToken: '', gateway: 'card', paymentReference: '1234 77'};
  const keys = [];
  let respond = signal =>
    new Promise((resolve, reject) => {
      signal.addEventListener('abort', () => reject(signal.reason), {once: true});
    });
  const fetch = t.mock.method(globalThis, 'fetch', (url, options) => {
    assert.equal(url, 'https://example.test/api/sales/checkout');
    keys.push(options.headers['Idempotency-Key']);
    return respond(options.signal);
  });

  const stalled = api.checkout(order);
  const {signal} = fetch.mock.calls[0].arguments[1];
  t.mock.timers.tick(api.timeouts.write - 1);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true);
  await assert.rejects(stalled, {kind: 'timeout'});
  const [originalKey] = keys;
  assert.match(
    originalKey,
    /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/
  );
  assert.ok(!storage.get('vendra-idempotency').includes(order.paymentReference));

  // A new client uses the persisted key, as after a reload.
  const reloaded = vfCreateApi();
  reloaded.setBase('https://example.test');
  respond = () => Promise.reject(new TypeError('Failed to fetch'));
  await assert.rejects(reloaded.checkout({...order}), {kind: 'network'});
  assert.equal(keys.at(-1), originalKey);

  Object.defineProperty(navigator, 'onLine', {configurable: true, value: false});
  try {
    await assert.rejects(reloaded.checkout(order), {kind: 'offline'});
    assert.equal(keys.at(-1), originalKey);
  } finally {
    delete navigator.onLine;
  }

  respond = async () => Response.json({detail: 'busy'}, {status: 503});
  await assert.rejects(reloaded.checkout(order), {
    kind: 'server',
    status: 503,
    body: {detail: 'busy'}
  });
  assert.equal(keys.at(-1), originalKey);

  respond = async () => Response.json({status: 'pending'}, {status: 201});
  await assert.rejects(reloaded.checkout(order), {kind: 'invalid-response'});
  assert.equal(keys.at(-1), originalKey);

  respond = async () => Response.json({detail: 'busy'}, {status: 503});
  const changedOrder = {...order, paymentReference: '1234 78'};
  await assert.rejects(reloaded.checkout(changedOrder), {kind: 'server'});
  const changedKey = keys.at(-1);
  assert.notEqual(changedKey, originalKey);

  respond = async () => Response.json({number: 'VN-1'});
  assert.equal((await reloaded.checkout(order)).number, 'VN-1');
  const confirmedKey = keys.at(-1);
  assert.notEqual(confirmedKey, changedKey);
  assert.equal(JSON.parse(storage.get('vendra-idempotency'))['checkout:guest'], undefined);
  await reloaded.checkout(order);
  assert.notEqual(keys.at(-1), confirmedKey);
});

test('checkout retries retain their key when browser storage is full', async t => {
  mockStorage(t);
  t.mock.method(localStorage, 'setItem', () => {
    throw new DOMException('Storage is full', 'QuotaExceededError');
  });
  const api = vfCreateApi();
  api.setBase('https://example.test');
  const fetch = t.mock.method(globalThis, 'fetch', async () => {
    throw new TypeError('Failed to fetch');
  });
  const order = {cartToken: '', gateway: 'card', paymentReference: '9999 01'};
  await assert.rejects(api.checkout(order), {kind: 'network'});
  await assert.rejects(api.checkout({...order}), {kind: 'network'});
  const keys = fetch.mock.calls.map(call => call.arguments[1].headers['Idempotency-Key']);
  assert.ok(keys[0]);
  assert.deepEqual(keys, [keys[0], keys[0]]);
});

test('catalog stock uses the read timeout and sends no idempotency key', async t => {
  const api = vfCreateApi();
  api.setBase('https://example.test');
  t.mock.timers.enable({apis: ['setTimeout']});
  const fetch = t.mock.method(
    globalThis,
    'fetch',
    (url, {signal}) =>
      new Promise((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), {once: true});
      })
  );

  const stalled = api.loadStock();
  const {signal, headers, method} = fetch.mock.calls[0].arguments[1];
  assert.equal(method, 'GET');
  assert.equal(headers['Idempotency-Key'], undefined);
  t.mock.timers.tick(api.timeouts.read - 1);
  assert.equal(signal.aborted, false);
  t.mock.timers.tick(1);
  assert.equal(signal.aborted, true);
  await assert.rejects(stalled, {kind: 'timeout'});
});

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
    const body = options.body && JSON.parse(options.body);
    const slug = body?.metadata.slug;
    calls.push([options.method, slug || url.split('/').at(-1)]);
    if (options.method === 'DELETE') {
      if (failDelete) throw new Error('Temporary failure');
      await deleting.promise;
      return new Response(null, {status: 204});
    }
    return Response.json({
      id: 900,
      isDefault: true,
      items: [
        {id: 703, sellableType: 'product', sellableId: 101},
        {id: slug === other ? 802 : failDelete ? 803 : 801, ...body}
      ]
    });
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

test('saved-item methods skip transport in demo mode', async t => {
  const api = vfCreateApi();
  api.setBase('');
  const fetch = t.mock.method(globalThis, 'fetch', () =>
    assert.fail('Unexpected saved-item request')
  );

  assert.equal(api.live, false);
  assert.equal(await api.saveItem('ivory'), null);
  assert.equal(await api.unsaveItem('ivory'), null);
  assert.equal(await api.loadSaved(), null);
  assert.equal(fetch.mock.callCount(), 0);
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
    return Response.json({
      id: 900,
      isDefault: true,
      items: [{id: 802, sellableType: 'product', sellableId: 103}]
    });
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
  assert.equal((await saveItem(product)).items[0].id, 802);
  assert.deepEqual(calls.at(-1), ['POST', 'https://example.test/api/customers/saved-items']);
});

test('reads the default wishlist across pages and distinguishes empty lists from failures', async t => {
  const {setBase, loadSaved, unsaveItem} = vfCreateApi();
  setBase('https://example.test/store');
  let response = {member: []};
  const calls = [];
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.credentials, 'include');
    calls.push([options.method, url]);
    if (options.method === 'DELETE') return new Response(null, {status: 204});
    if (url.endsWith('?page=2')) {
      return Response.json({
        member: [
          {
            id: 900,
            isDefault: true,
            items: [
              {id: 701, sellableType: 'product', sellableId: 103, metadata: {slug: 'lavender'}},
              {id: 702, sellableType: 'other', sellableId: 102}
            ]
          }
        ]
      });
    }
    return response instanceof Response ? response : Response.json(response);
  });
  mockStorage(t, {'vendra-saved-map': '{"VF-8RD5WN":900}'});

  assert.deepEqual(await loadSaved(), []);
  assert.equal(await unsaveItem('VF-8RD5WN'), null);
  response = {};
  await assert.rejects(loadSaved(), /Invalid Laravel wishlist collection/);
  response = new Response(null, {status: 503});
  await assert.rejects(loadSaved(), {status: 503});
  response = {
    'hydra:member': [
      {isDefault: false, items: [{id: 705, sellableType: 'product', sellableId: 102}]}
    ],
    'hydra:view': {'hydra:next': 'https://laravel.example.test/api/customers/wishlists?page=2'}
  };
  assert.deepEqual(await loadSaved(), ['VF-8RD5WN']);
  assert.equal(await unsaveItem('VF-8RD5WN'), true);
  assert.deepEqual(calls.slice(-2), [
    ['GET', 'https://example.test/store/api/customers/wishlists?page=2'],
    ['DELETE', 'https://example.test/store/api/customers/saved-items/701']
  ]);
});

test('ignores late responses and queued writes after a wishlist session ends', async t => {
  const {setBase, loadSaved, saveItem, unsaveItem} = vfCreateApi();
  setBase('https://example.test');
  const storage = mockStorage(t);
  let activeCustomer = 'first';
  const first = {customerId: 'first', owns: () => activeCustomer === 'first'};
  const second = {customerId: 'second', owns: () => activeCustomer === 'second'};
  const saved = 'VF-8RD5WN';
  const read = Promise.withResolvers();
  const write = Promise.withResolvers();
  const started = Promise.withResolvers();
  const wishlist = {isDefault: true, items: [{id: 701, sellableType: 'product', sellableId: 103}]};
  const fetch = t.mock.method(globalThis, 'fetch', async (url, options) => {
    if (options.method === 'GET') return Response.json(await read.promise);
    started.resolve();
    await write.promise;
    return Response.json(wishlist);
  });

  const loading = loadSaved(first);
  const saving = saveItem(saved, first);
  const removing = unsaveItem(saved, first);
  await started.promise;
  activeCustomer = 'second';
  read.resolve({member: [wishlist]});
  assert.equal(await loading, null);
  assert.deepEqual(await loadSaved(second), [saved]);
  activeCustomer = null;
  write.resolve();
  assert.deepEqual(await Promise.all([saving, removing]), [null, null]);
  assert.equal(await loadSaved(second), null);
  assert.equal(storage.get('vendra-saved-map-owner'), 'second');
  assert.equal(fetch.mock.callCount(), 3);
});
