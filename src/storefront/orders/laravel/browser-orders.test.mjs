import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {test} from 'node:test';
import {liveOrderStatus} from '../order-status.js';
import {handleBrowserOrders} from './browser-orders.ts';

const fixtures = JSON.parse(
  readFileSync(new URL('../../../../tests/fixtures/laravel-order-contract.json', import.meta.url))
);
const base = 'https://api.example.test';
const cookie = 'a'.repeat(64);
const expiresAt = '2099-12-24T11:00:00Z';
const service = {
  origin: 'https://flowers.example.test',
  client: {
    async restore(id) {
      assert.equal(id, cookie);
      return {
        accessToken: 'server-only-token',
        expiresAt,
        customer: {id: 42, email: 'shopper@example.test'}
      };
    }
  }
};
const invoke = (query, fetch, locale = 'en', session = cookie) =>
  handleBrowserOrders(new URLSearchParams(query), session, service, base, locale, fetch);

test('returns paginated history privately and distinguishes an empty history', async () => {
  const full = await invoke('page=1&customer=42', async (url, init) => {
    assert.equal(url.href, base + '/api/sales/orders?page=1');
    assert.equal(init.headers.get('Origin'), service.origin);
    assert.equal(init.headers.get('Authorization'), 'Bearer server-only-token');
    assert.equal(init.cache, 'no-store');
    return Response.json({
      member: [fixtures.order],
      totalItems: 2,
      view: {next: 'https://untrusted.invalid/?page=2'}
    });
  });
  assert.equal(full.headers.get('Cache-Control'), 'private, no-store');
  const history = await full.json();
  assert.equal(history.customerId, 42);
  assert.equal(history.hasNext, true);
  assert.equal(history.orders[0].number, fixtures.order.number);
  assert.equal(Object.hasOwn(history.orders[0], 'lines'), false);
  assert.doesNotMatch(
    JSON.stringify(history),
    /example\.test|server-only-token|untrusted\.invalid/
  );

  const empty = await invoke('page=1', async () =>
    Response.json({'hydra:member': [], 'hydra:totalItems': 0})
  );
  assert.equal(empty.status, 200);
  assert.deepEqual(await empty.json(), {customerId: 42, expiresAt, orders: [], hasNext: false});
});

test('withholds order reads from guests, malformed requests and a substituted session', async () => {
  const noFetch = () => assert.fail('Laravel order API must not be called');
  const guest = await invoke('order=1', noFetch, 'en', '');
  const changed = await invoke('page=1&customer=43', noFetch);
  const malformed = await invoke('order=1&order=2', noFetch);
  assert.equal(guest.status, 401);
  assert.equal(changed.status, 401);
  assert.equal(malformed.status, 404);
});

test('maps inaccessible and missing details to the same response and reports upstream failure', async () => {
  for (const status of [403, 404]) {
    const response = await invoke('order=1', async () =>
      Response.json({message: 'Private response'}, {status})
    );
    assert.equal(response.status, 404);
    assert.equal(await response.text(), '');
  }
  const outage = await invoke('page=1', async () => Response.json({}, {status: 503}));
  assert.equal(outage.status, 502);
});

test('reads owned detail with localized status and omits private delivery, payment and line metadata', async () => {
  for (const [locale, status, label] of [
    ['en', 'confirmed', 'Confirmed'],
    ['fa', 'completed', 'تکمیل شده']
  ]) {
    const response = await invoke(
      'order=1',
      async (url, init) => {
        assert.equal(url.href, base + '/api/sales/orders/1');
        assert.equal(init.headers.get('Accept-Language'), locale);
        return Response.json({
          ...fixtures.order,
          status,
          scheduledDeliveryDate: '2026-12-24',
          recipientName: 'Private recipient',
          addressId: 55,
          paymentReference: 'Private payment',
          cardMessage: 'Private message'
        });
      },
      locale
    );
    assert.equal(response.status, 200);
    const detail = await response.json();
    assert.equal(liveOrderStatus(detail.order.status, locale), label);
    assert.equal(detail.customerId, 42);
    assert.equal(detail.order.scheduledDeliveryDate, '2026-12-24');
    assert.equal(detail.order.lines[0].name, fixtures.order.lines[0].name);
    assert.deepEqual(Object.keys(detail.order.lines[0]), ['id', 'name', 'quantity', 'lineAmount']);
    assert.doesNotMatch(JSON.stringify(detail), /Private|addressId|server-only-token/);
  }
});

test('rejects malformed or mismatched order results before publishing them', async () => {
  for (const order of [
    {...fixtures.order, id: 2},
    {...fixtures.order, totalAmount: -1},
    {...fixtures.order, lines: [{...fixtures.order.lines[0], quantity: 0}]}
  ]) {
    const result = await invoke('order=1&customer=42', async () => Response.json(order));
    assert.equal(result.status, 502);
  }
  const duplicate = await invoke('page=1&customer=42', async () =>
    Response.json({member: [fixtures.order, fixtures.order], totalItems: 2})
  );
  assert.equal(duplicate.status, 502);
});
