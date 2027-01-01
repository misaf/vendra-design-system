import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createLaravelHttp} from '../../../platform/server/laravel-http.ts';
import {loadLiveCategories, loadLiveProductPage, lookupLiveProduct} from './catalog.mjs';
import {catalogPriceRange} from './price.js';

const context = {
  base: 'https://florist-backend.example.test/store',
  storefrontOrigin: 'https://florist.example.test/',
  locale: 'en'
};
const product = {
  token: 'LIVE-1',
  latestProductPrice: {amount: 99, currency: 'USD'},
  effectiveProductPrice: {amount: 240000, currency: 'IRT'}
};
const category = {id: 7, slug: {en: 'roses'}, name: {en: 'Roses'}, active: true};

test('reads one requested page from a 765-product catalog with included prices', async t => {
  const size = 12;
  const catalog = Array.from({length: 765}, (_, i) => ({
    attributes: {token: 'LIVE-' + (i + 1)},
    relationships: {
      effectiveProductPrice: {data: {id: String(i + 1), type: 'ProductPrice'}}
    }
  }));
  const request = t.mock.method(globalThis, 'fetch', async (url, {headers}) => {
    assert.equal(url.pathname, '/store/api/catalog/products');
    assert.equal(headers.get('Accept'), 'application/vnd.api+json');
    assert.equal(headers.get('Accept-Language'), 'fa');
    assert.equal(headers.get('Origin'), context.storefrontOrigin.slice(0, -1));
    assert.equal(url.searchParams.get('categoryId'), '7');
    assert.equal(url.searchParams.get('inStock'), '1');
    assert.equal(url.searchParams.get('search'), 'rose');
    assert.equal(url.searchParams.get('sort[position]'), 'asc');
    assert.equal(url.searchParams.get('include'), 'effectiveProductPrice,multimedia');
    const page = Number(url.searchParams.get('page[page]'));
    assert.equal(Number(url.searchParams.get('page[itemsPerPage]')), size);
    const data = catalog.slice((page - 1) * size, page * size);
    return Response.json({
      data,
      meta: {totalItems: catalog.length},
      links: {next: '?page[page]=' + (page + 1)},
      included: data.map(({relationships}) => ({
        ...relationships.effectiveProductPrice.data,
        attributes: {amount: 240000, currency: 'IRT'}
      }))
    });
  });
  const backend = createLaravelHttp({...context, locale: 'fa'});
  for (const page of [1, 2, 64]) {
    const {products, total} = await loadLiveProductPage(backend, {
      categoryId: '7',
      search: 'rose',
      inStock: '1',
      'sort[position]': 'asc',
      'page[page]': String(page),
      'page[itemsPerPage]': String(size)
    });
    assert.equal(total, 765);
    assert.equal(products.length, page === 64 ? 9 : size);
    assert.equal(products[0].token, 'LIVE-' + ((page - 1) * size + 1));
    assert.deepEqual(products[0].effectiveProductPrice, {amount: 240000, currency: 'IRT'});
  }
  assert.equal(request.mock.callCount(), 3);
});

test('loads active category data and keeps an empty live catalog empty', async t => {
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(options.headers.get('Origin'), null);
    assert.equal(options.headers.get('Accept-Language'), 'fa');
    if (url.pathname.endsWith('/products')) return Response.json({data: [], meta: {totalItems: 0}});
    return Response.json({
      data: [category, {...category, id: 8, active: false}].map(attributes => ({attributes}))
    });
  });
  const tenantBackend = createLaravelHttp({base: context.base, locale: 'fa'});
  assert.deepEqual(await loadLiveCategories(tenantBackend), [{...category, multimedia: []}]);
  assert.deepEqual(await loadLiveProductPage(tenantBackend, {}), {products: [], total: 0});
});

test('joins category media by relationship on each JSON:API page', async t => {
  const image = {url: 'storage/roses.jpg', mimeType: 'image/jpeg'};
  const imageId = '/api/content/multimedia/21';
  const {id, ...fields} = category;
  const attributes = {...fields, _id: id + 1};
  const paths = [];
  t.mock.method(globalThis, 'fetch', async (url, {headers}) => {
    paths.push(url.pathname + url.search);
    assert.equal(headers.get('Accept'), 'application/vnd.api+json');
    assert.equal(url.searchParams.get('include'), 'multimedia');
    if (paths.length === 1) {
      return Response.json({
        data: [{attributes: category, relationships: {multimedia: {data: []}}}],
        links: {next: '?page%5Bpage%5D=2'}
      });
    }
    return Response.json({
      data: [
        {
          attributes,
          relationships: {
            multimedia: {
              data: [
                {type: 'Multimedia', id: '/api/content/multimedia/99'},
                {type: 'Multimedia', id: imageId}
              ]
            }
          }
        }
      ],
      included: [
        {type: 'Unrelated', id: imageId, attributes: {url: '/wrong.jpg'}},
        {type: 'Multimedia', id: imageId, attributes: image}
      ]
    });
  });
  assert.deepEqual(await loadLiveCategories(createLaravelHttp(context)), [
    {...category, multimedia: []},
    {...fields, id: 8, multimedia: [image]}
  ]);
  assert.equal(paths.length, 2);
});

test('rejects upstream errors and malformed collections', async t => {
  const fetchMock = t.mock.method(
    globalThis,
    'fetch',
    async () => new Response(null, {status: 503})
  );
  await assert.rejects(loadLiveProductPage(createLaravelHttp(context), {}), {
    kind: 'http',
    status: 503
  });
  fetchMock.mock.mockImplementation(async () => Response.json({unexpected: []}));
  await assert.rejects(loadLiveProductPage(createLaravelHttp(context), {}), /Laravel catalog page/);
});

test('rejects category pagination that leaves the endpoint or loops', async t => {
  for (const next of [
    'https://elsewhere.example.test/store/api/catalog/product-categories',
    '/store/api/sales/orders',
    '?include=multimedia'
  ]) {
    const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
      Response.json({data: [{attributes: category}], links: {next}})
    );
    await assert.rejects(loadLiveCategories(createLaravelHttp(context)), /Laravel pagination/);
    assert.equal(fetchMock.mock.callCount(), 1);
    fetchMock.mock.restore();
  }
});

test('looks up the exact product despite more than 50 pages of price history', async t => {
  const price = {id: 201, amount: 0, currency: 'IRT'};
  const referenced = {...product, effectiveProductPrice: '/api/catalog/product-prices/201'};
  const unrelated = {token: 'OTHER', effectiveProductPrice: '/api/catalog/product-prices/202'};
  const paths = [];
  t.mock.method(globalThis, 'fetch', async url => {
    paths.push(url.pathname + url.search);
    if (url.pathname.endsWith('/products')) {
      assert.equal(url.searchParams.get('token'), product.token);
      return Response.json({member: [unrelated, referenced]});
    }
    if (url.pathname.endsWith('/product-prices')) {
      const page = Number(url.searchParams.get('page') ?? 1);
      return Response.json({
        member: [page === 1 ? price : {...price, id: 201 + page}],
        view: page < 51 ? {next: '?itemsPerPage=100&page=' + (page + 1)} : {}
      });
    }
    if (url.pathname.endsWith('/product-prices/201')) return Response.json(price);
    assert.fail('Unexpected catalog request: ' + url.href);
  });
  assert.deepEqual(await lookupLiveProduct(createLaravelHttp(context), product.token), {
    kind: 'found',
    product: {...product, effectiveProductPrice: price},
    price: {amount: 0, currency: 'IRT'}
  });
  assert.deepEqual(paths, [
    '/store/api/catalog/products?token=LIVE-1',
    '/store/api/catalog/product-prices/201'
  ]);
});

test('a successful lookup with no exact match skips unrelated price references', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      member: [{...product, effectiveProductPrice: '/api/catalog/product-prices/201'}]
    })
  );
  assert.deepEqual(await lookupLiveProduct(createLaravelHttp(context), 'MISSING'), {
    kind: 'missing'
  });
  assert.equal(fetchMock.mock.callCount(), 1);
});

test('an existing product can have no usable current price', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch');
  for (const effectiveProductPrice of [
    undefined,
    null,
    {amount: '240000', currency: 'IRT'},
    {amount: -1, currency: 'IRT'},
    {amount: 240000, currency: ''},
    '/api/catalog/product-prices/999'
  ]) {
    const unpriced = {...product, effectiveProductPrice};
    fetchMock.mock.mockImplementation(async url => {
      if (url.pathname.endsWith('/products')) return Response.json({member: [unpriced]});
      assert.equal(url.pathname, '/store/api/catalog/product-prices/999');
      return new Response(null, {status: 404});
    });
    const result = await lookupLiveProduct(createLaravelHttp(context), product.token);
    assert.equal(result.kind, 'found');
    assert.equal(result.product.token, product.token);
    assert.equal(result.price, null);
  }
});

test('upstream failure, timeout and malformed data make the lookup unavailable', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch');
  for (const fetch of [
    async () => new Response(null, {status: 503}),
    async () => new Response(null, {status: 404}),
    async () => Response.json({unexpected: []}),
    async () => {
      throw new DOMException('Catalog deadline expired', 'TimeoutError');
    }
  ]) {
    fetchMock.mock.mockImplementation(fetch);
    assert.deepEqual(await lookupLiveProduct(createLaravelHttp(context), product.token), {
      kind: 'unavailable'
    });
  }

  fetchMock.mock.mockImplementation(async url =>
    url.pathname.endsWith('/products')
      ? Response.json({
          member: [{...product, effectiveProductPrice: '/api/catalog/product-prices/201'}]
        })
      : new Response(null, {status: 503})
  );
  assert.deepEqual(await lookupLiveProduct(createLaravelHttp(context), product.token), {
    kind: 'unavailable'
  });
});

test('isolates concurrent requests for the same product code across tenants and customers', async t => {
  const tenants = {
    'https://florist.example.test': {
      base: 'https://first-backend.example.test/store',
      locale: 'en',
      customerAccessToken: 'customer-first',
      amount: 1250
    },
    'https://gol.example.test': {
      base: 'https://second-backend.example.test/store',
      locale: 'fa',
      customerAccessToken: 'customer-second',
      amount: 2750
    }
  };
  const observed = [];
  t.mock.method(globalThis, 'fetch', async (url, {headers, credentials}) => {
    const origin = headers.get('Origin');
    const tenant = tenants[origin];
    assert.ok(tenant);
    assert.equal(url.origin, new URL(tenant.base).origin);
    assert.equal(headers.get('Accept-Language'), tenant.locale);
    assert.equal(headers.get('Authorization'), 'Bearer ' + tenant.customerAccessToken);
    assert.equal(credentials, 'omit');
    observed.push([origin, url.pathname]);
    if (url.pathname === '/store/api/catalog/products') {
      assert.equal(url.searchParams.get('token'), product.token);
      return Response.json({
        member: [{...product, effectiveProductPrice: '/api/catalog/product-prices/201'}]
      });
    }
    assert.equal(url.pathname, '/store/api/catalog/product-prices/201');
    return Response.json({id: 201, amount: tenant.amount, currency: 'IRT'});
  });

  const results = await Promise.all(
    Object.entries(tenants).map(([storefrontOrigin, tenant]) =>
      lookupLiveProduct(createLaravelHttp({...tenant, storefrontOrigin}), product.token)
    )
  );
  assert.deepEqual(
    results.map(result => result.price?.amount),
    [1250, 2750]
  );
  assert.equal(observed.length, 4);
});

test('derives the slider limits and decimal scale from the effective price in minor units', () => {
  assert.deepEqual(catalogPriceRange({amount: 239.99, minorAmount: 23999, currency: 'USD'}), {
    max: 23999,
    step: 1,
    currency: 'USD',
    minorUnitsPerMajor: 100
  });
  assert.deepEqual(catalogPriceRange({amount: 1500, minorAmount: 1500, currency: 'JPY'}), {
    max: 1500,
    step: 1,
    currency: 'JPY',
    minorUnitsPerMajor: 1
  });
  assert.deepEqual(catalogPriceRange({amount: 240000, minorAmount: 240000, currency: 'IRT'}), {
    max: 240000,
    step: 1,
    currency: 'IRT',
    minorUnitsPerMajor: 1
  });
  for (const price of [
    null,
    {amount: 0, minorAmount: 0, currency: 'USD'},
    {amount: 10, minorAmount: 13, currency: 'USD'},
    {amount: 10, currency: 'USD'}
  ])
    assert.equal(catalogPriceRange(price), undefined);
});

test('does not use a historical or different-currency relationship for a missing effective price', async t => {
  t.mock.method(globalThis, 'fetch', async () =>
    Response.json({
      data: [
        {
          attributes: {token: 'UNPRICED'},
          relationships: {
            effectiveProductPrice: {data: null},
            latestProductPrice: {data: {type: 'ProductPrice', id: 'legacy'}}
          }
        }
      ],
      included: [
        {
          type: 'ProductPrice',
          id: 'legacy',
          attributes: {amount: 50, currency: 'USD', minorAmount: 5000}
        }
      ],
      meta: {totalItems: 1}
    })
  );
  const {products} = await loadLiveProductPage(createLaravelHttp(context), {});
  assert.equal(products[0].effectiveProductPrice, null);
  assert.equal(catalogPriceRange(products[0].effectiveProductPrice), undefined);
});
