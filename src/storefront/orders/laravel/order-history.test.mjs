import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {createVendraApi} from '../../../platform/server/laravel/index.mjs';
import {liveOrderStatus} from '../order-status.js';

const {order} = JSON.parse(
  readFileSync(new URL('../../../../tests/fixtures/laravel-order-contract.json', import.meta.url))
);
const options = {
  apiOrigin: 'https://api.example.test',
  storefrontOrigin: 'https://tenant.example.test',
  customerAccessToken: 'fixture-customer',
  locale: 'fa'
};

test('reads one tenant and customer scoped history page and omits payment and recipient details', async () => {
  const api = createVendraApi({
    ...options,
    fetch: async (url, {headers, cache}) => {
      assert.equal(url.href, options.apiOrigin + '/api/sales/orders?page=2');
      assert.equal(headers.get('Authorization'), 'Bearer fixture-customer');
      assert.equal(headers.get('Origin'), options.storefrontOrigin);
      assert.equal(headers.get('Accept-Language'), 'fa');
      assert.equal(cache, 'no-store');
      return Response.json({member: [{...order, recipientPhone: 'private'}], totalItems: 31});
    }
  });
  const result = await api.listOrders(2);
  assert.equal(result.page, 2);
  assert.equal(result.total, 31);
  assert.equal(result.orders[0].number, order.number);
  assert.equal(result.orders[0].status, order.status);
  for (const field of ['cardMessage', 'recipientPhone', 'paymentReference'])
    assert.equal(Object.hasOwn(result.orders[0], field), false);
});

test('distinguishes empty authenticated history from a missing session or rejected request', async () => {
  const empty = createVendraApi({
    ...options,
    fetch: async () => Response.json({'hydra:member': [], 'hydra:totalItems': 0})
  });
  assert.deepEqual(await empty.listOrders(), {page: 1, total: 0, orders: []});
  const guest = createVendraApi({
    ...options,
    customerAccessToken: '',
    fetch: async () => assert.fail('Guest must never call order history')
  });
  await assert.rejects(guest.listOrders(), {kind: 'unauthorized'});
  const expired = createVendraApi({
    ...options,
    fetch: async () => Response.json({}, {status: 401})
  });
  await assert.rejects(expired.listOrders(), {kind: 'unauthorized'});
});

test('labels Laravel order status in English and Persian and handles unfamiliar values', () => {
  assert.equal(liveOrderStatus('pending', 'en'), 'Pending');
  assert.equal(liveOrderStatus('completed', 'fa'), 'تکمیل شده');
  assert.equal(liveOrderStatus('toString', 'en'), 'Status unavailable');
});
