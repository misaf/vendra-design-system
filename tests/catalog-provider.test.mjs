import assert from 'node:assert/strict';
import test from 'node:test';
import {catalogQuery} from '../src/storefront/catalog/catalog-query.ts';
import {catalogReader} from '../src/storefront/catalog/catalog-reader.ts';
import {createSampleCatalogProvider} from '../src/storefront/catalog/sample-catalog-provider.ts';
import {publicCatalogModel} from '../src/storefront/catalog/public-catalog.ts';

const settings = {languages: ['fa'], defaultLanguage: 'fa'};
const publicSettings = {size: 12, all: 'همه گل‌ها', saved: true};

test('demo evaluates all matching products before cumulative paging and shares query/card contracts', () => {
  const provider = createSampleCatalogProvider('fa', settings);
  const first = provider.read(catalogQuery('shop', {sort: 'low', stock: true}));
  const second = provider.read(catalogQuery('shop', {sort: 'low', stock: true, page: 2}));
  assert.equal(first.paging.kind, 'cumulative');
  assert.equal(first.paging.total, second.paging.total);
  assert.deepEqual(second.products.slice(0, first.products.length), first.products);
  assert.ok(second.products.every(product => product.stock?.status !== 'out'));
  assert.ok(
    second.products.every(
      (product, index) =>
        index === 0 || second.products[index - 1].tracking.price <= product.tracking.price
    )
  );
  const equivalent = publicCatalogModel(
    first.query,
    {
      categories: first.categories.slice(1),
      products: first.products,
      total: first.paging.total,
      page: 1
    },
    publicSettings
  );
  assert.deepEqual(equivalent.products, first.products);
  assert.equal(equivalent.paging.total, first.paging.total);
  assert.equal(equivalent.capabilities.saved, 'customer');
  assert.equal(equivalent.capabilities.price, undefined);
  assert.equal(equivalent.query.sort, 'low');
});

test('Laravel window preserves server order and total without inventing merchandising or fallback', () => {
  const query = catalogQuery('shop', {
    live: true,
    cat: 'all',
    page: 63,
    sort: 'newest',
    stock: true,
    filters: ['ready'],
    date: 'tomorrow',
    min: 20
  });
  assert.equal(query.category, 'all');
  const products = [
    {id: 'second', name: 'گل', price: '$20', images: []},
    {id: 'first', name: 'Rose', price: '$10', images: []}
  ];
  const model = publicCatalogModel(
    query,
    {categories: [], products, total: 765, page: 63},
    publicSettings
  );
  assert.equal(model.paging.kind, 'window');
  assert.equal(model.paging.total, 765);
  assert.deepEqual(model.products, products);
  assert.deepEqual(model.query.filters, []);
  assert.equal(model.query.min, 20);
  assert.equal(model.query.date, '');
  assert.equal(model.query.stock, true);
  const empty = publicCatalogModel(
    query,
    {categories: [], products: [], total: 0, page: 1},
    publicSettings
  );
  assert.equal(empty.state, 'empty');
  assert.equal(publicCatalogModel(query, null, publicSettings, true).state, 'missing');
  const failed = catalogReader(undefined, true, 'fa', settings).read(query);
  assert.equal(failed.state, 'failed');
  assert.deepEqual(failed.products, []);
  assert.equal(failed.capabilities.saved, 'unsupported');
});

test('current customer wishlist controls are authorized and preserve the backend identifier', async () => {
  const {createElement} = await import('react');
  const {renderToStaticMarkup} = await import('react-dom/server');
  const {WishlistContext} =
    await import('../src/storefront/customer/saved/live-wishlist-context.ts');
  const {useCatalogFavorite} = await import('../src/storefront/catalog/useCatalogFavorite.js');
  const product = {id: 'public-token', laravelId: 71};
  const calls = [];
  const state = {kind: 'ready', customerId: 1, expiresAt: '', items: [{id: 11, sellableId: 71}]};
  function Probe({capability, expected}) {
    const action = useCatalogFavorite(capability, undefined)(product);
    assert.equal(action.fav, expected);
    if (expected !== undefined) {
      assert.equal(action.favoriteDisabled, true);
      action.toggleFav();
    } else assert.equal(action.toggleFav, undefined);
    return null;
  }
  const provider = (state, capability, expected) =>
    createElement(
      WishlistContext.Provider,
      {value: {state, pending: true, toggle: id => calls.push(id)}},
      createElement(Probe, {capability, expected})
    );
  renderToStaticMarkup(provider(state, 'customer', true));
  renderToStaticMarkup(provider({kind: 'guest'}, 'customer', undefined));
  renderToStaticMarkup(provider(state, 'unsupported', undefined));
  assert.deepEqual(calls, [71]);
});

test('live catalog preserves authoritative range metadata and explicit zero bounds', () => {
  const query = catalogQuery('shop', {live: true, min: 0, max: 12500, sort: 'high'});
  const priceRange = {max: 25000, step: 1, currency: 'USD', minorUnitsPerMajor: 100};
  const model = publicCatalogModel(
    query,
    {categories: [], products: [], total: 0, page: 1, priceRange},
    publicSettings
  );
  assert.deepEqual(model.capabilities.price, priceRange);
  assert.deepEqual(model.capabilities.sorts, ['featured', 'newest', 'low', 'high']);
  assert.equal(model.query.min, 0);
  assert.equal(model.query.max, 12500);
  assert.equal(model.query.sort, 'high');
  assert.equal(model.state, 'empty');
});
