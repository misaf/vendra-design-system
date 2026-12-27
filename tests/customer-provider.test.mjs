import assert from 'node:assert/strict';
import {test} from 'node:test';
import {
  decodeCustomerIdentity,
  decodeWishlist,
  decodeSavedItem
} from '../src/storefront/customer/customer-validation.ts';
import {
  readCustomerIdentity,
  customerSessionAction
} from '../src/storefront/customer/customer-session-client.ts';
import {publicSavedModel} from '../src/storefront/customer/saved/public-saved-model.ts';

const expiresAt = new Date(Date.now() + 3600000).toISOString();
const identity = {id: 101, email: 'fixture@example.test', expiresAt};
const item = {id: 801, sellableId: 71};
const product = {
  id: 'RICH',
  laravelId: 71,
  name: 'Garden roses',
  nameKind: 'title',
  price: '240,000 Toman',
  images: [
    {src: '/api/storefront-media/?owner=product&record=71&media=63', width: 100, height: 100}
  ],
  stock: {status: 'in'}
};
const snapshot = {customerId: 101, expiresAt, items: [item], products: {71: product}};

test('validates private customer identity and rejects malformed or expired responses', () => {
  assert.deepEqual(decodeCustomerIdentity({...identity, accessToken: 'secret'}), identity);
  for (const payload of [
    {...identity, id: -1},
    {...identity, id: 1.5},
    {...identity, email: ''},
    {...identity, expiresAt: '2000-01-01'},
    {...identity, expiresAt: 'invalid'},
    null
  ])
    assert.equal(decodeCustomerIdentity(payload), null);
});

test('normalizes saved item records and only accepts cards matching the authorized list', () => {
  assert.deepEqual(decodeSavedItem({...item, customerId: 999}), item);
  assert.equal(decodeSavedItem({id: 0, sellableId: 71}), null);
  assert.deepEqual(decodeWishlist(snapshot), snapshot);
  for (const payload of [
    {...snapshot, items: [item, item]},
    {...snapshot, items: [item, {...item, id: 802}]},
    {...snapshot, expiresAt: '2000-01-01'},
    {...snapshot, customerId: 0},
    {...snapshot, products: []}
  ])
    assert.equal(decodeWishlist(payload), null);
  assert.deepEqual(
    decodeWishlist({...snapshot, products: {71: {...product, laravelId: 72}, 72: product}})
      .products,
    {}
  );
  const sanitized = decodeWishlist({
    ...snapshot,
    products: {
      71: {
        ...product,
        images: [
          {src: '//other.example.test/a.png'},
          {
            src: '/api/storefront-media/?owner=product&record=71&media=63',
            srcSet: 'https://other.example.test/a.png 480w'
          }
        ]
      }
    }
  });
  assert.deepEqual(sanitized.products[71].images, [{src: product.images[0].src}]);
});

test('saved presentation hides another customer and preserves unavailable entries for removal', () => {
  const calls = [];
  const wishlist = {
    state: {kind: 'ready', ...snapshot},
    pending: false,
    refresh() {},
    toggle: id => calls.push(id)
  };
  const link = id => ({href: '/en/product/' + id + '/'});
  assert.equal(publicSavedModel(wishlist, link, 'Unavailable', 102).state, 'loading');
  assert.deepEqual(publicSavedModel(wishlist, link, 'Unavailable', 102).items, []);
  const model = publicSavedModel(wishlist, link, 'Unavailable', 101);
  assert.equal(model.items[0].href, '/en/product/RICH/');
  model.items[0].remove();
  assert.deepEqual(calls, [71]);
  const missing = publicSavedModel(
    {...wishlist, state: {...wishlist.state, products: {}}},
    link,
    'Unavailable',
    101
  );
  assert.equal(missing.items[0].name, 'Unavailable');
  assert.equal(missing.items[0].href, undefined);
  missing.items[0].remove();
  assert.deepEqual(calls, [71, 71]);
  assert.equal(publicSavedModel(null, link, 'Unavailable').state, 'unsupported');
});

test('customer actions require actual acceptance and identity restores never use uncertain data', async () => {
  const signal = new AbortController().signal;
  assert.deepEqual(
    await readCustomerIdentity('/api/customer-session/', signal, async (url, init) => {
      assert.match(url, /identity=1/);
      assert.equal(init.cache, 'no-store');
      return Response.json(identity);
    }),
    {kind: 'customer', customer: {id: 101, email: identity.email}, expiresAt}
  );
  assert.deepEqual(
    await readCustomerIdentity('/api/customer-session/', signal, async () =>
      Response.json({}, {status: 401})
    ),
    {kind: 'guest'}
  );
  assert.deepEqual(
    await readCustomerIdentity('/api/customer-session/', signal, async () =>
      Response.json({id: 101})
    ),
    {kind: 'unavailable'}
  );
  for (const [status, kind] of [
    [204, 'accepted'],
    [422, 'invalid'],
    [429, 'limited'],
    [502, 'unavailable'],
    [200, 'unavailable']
  ])
    assert.equal(
      (
        await customerSessionAction(
          '/api/customer-session/',
          'POST',
          {email: 'test@example.test', password: 'test'},
          async () => new Response(null, {status})
        )
      ).kind,
      kind
    );
  assert.equal(
    (
      await customerSessionAction(
        '/api/customer-session/',
        'DELETE',
        {customerId: 101},
        async () => new Response(null, {status: 409})
      )
    ).kind,
    'changed'
  );
});
