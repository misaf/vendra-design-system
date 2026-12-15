import assert from 'node:assert/strict';
import {test} from 'node:test';
import {createCustomerWishlist} from './wishlist.mjs';

const item = {id: 98, sellableId: 764, sellableType: 'product'};
const defaultList = {isDefault: true, items: [item]};
const base = 'https://laravel.example.test';
const storefrontOrigin = 'https://flowers.example.test';

test('reads the default wishlist and saves and removes by Laravel identifiers', async () => {
  const calls = [];
  const wishlist = createCustomerWishlist({
    base,
    storefrontOrigin,
    customerAccessToken: 'signed-in-customer',
    fetch: async (url, init) => {
      calls.push([init.method, url.pathname + url.search]);
      assert.equal(init.headers.get('Origin'), storefrontOrigin);
      assert.equal(init.headers.get('Authorization'), 'Bearer signed-in-customer');
      if (init.method === 'POST') {
        assert.deepEqual(JSON.parse(init.body), {sellableType: 'product', sellableId: 764});
        return Response.json(defaultList, {status: 201});
      }
      if (init.method === 'DELETE') return new Response(null, {status: 204});
      if (url.search) return Response.json({member: [defaultList]});
      return Response.json({member: [], view: {next: '?page=2'}});
    }
  });
  assert.deepEqual(await wishlist.listProducts(), [item]);
  assert.deepEqual(await wishlist.saveProduct(764), item);
  await wishlist.removeProduct(98);
  assert.deepEqual(calls, [
    [undefined, '/api/customers/wishlists'],
    [undefined, '/api/customers/wishlists?page=2'],
    ['POST', '/api/customers/saved-items'],
    ['DELETE', '/api/customers/saved-items/98']
  ]);
});

test('scopes wishlist requests to each session and distinguishes empty lists from errors', async () => {
  const fetchWishlist = async (_url, {headers}) => {
    const scope = [headers.get('Origin'), headers.get('Authorization')];
    if (scope[0] !== storefrontOrigin) return Response.json({}, {status: 403});
    if (scope[1] === 'Bearer first') return Response.json({member: [defaultList]});
    if (scope[1] === 'Bearer second') return Response.json({member: []});
    return Response.json({}, {status: 401});
  };
  const wishlist = (token, origin = storefrontOrigin) =>
    createCustomerWishlist({
      base,
      storefrontOrigin: origin,
      customerAccessToken: token,
      fetch: fetchWishlist
    });
  const result = await Promise.all([
    wishlist('first').listProducts(),
    wishlist('second').listProducts()
  ]);
  assert.deepEqual(result, [[item], []]);
  assert.throws(() => wishlist(''), {kind: 'unauthorized'});
  await assert.rejects(wishlist('expired').listProducts(), {kind: 'unauthorized'});
  await assert.rejects(wishlist('first', 'https://other.example.test').listProducts(), {
    kind: 'forbidden'
  });
});
