import {
  restoreCustomerCredential,
  type browserCustomerSession
} from '../../../platform/server/browser-customer-session.ts';
import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {createLaravelHttp} from '../../../platform/server/laravel-http.ts';
import {readOrderHistory} from './order-history-resource.mjs';
import {orderFromApi} from './order-resource.mjs';

type Service = NonNullable<ReturnType<typeof browserCustomerSession>>;
type Order = ReturnType<typeof orderFromApi>;

function reply(status: number, body?: unknown) {
  const headers = {'Cache-Control': 'private, no-store'};
  return body === undefined
    ? new Response(null, {status, headers})
    : Response.json(body, {status, headers});
}

export function orderResourceId(value: string | null) {
  if (value === null || !/^[1-9]\d*$/.test(value)) return null;
  const number = Number(value);
  return Number.isSafeInteger(number) ? number : null;
}

function orderSummary({id, number, status, currencyCode, totalAmount, placedAt}: Order) {
  return {id, number, status, currencyCode, totalAmount, placedAt};
}

function orderDetail(order: Order) {
  return {
    ...orderSummary(order),
    scheduledDeliveryDate: order.scheduledDeliveryDate ?? null,
    deliveryAmount: order.deliveryAmount,
    itemsAmount: order.itemsAmount,
    lines: order.lines.map(({id, name, quantity, lineAmount}) => ({id, name, quantity, lineAmount}))
  };
}

export async function handleBrowserOrders(
  query: URLSearchParams,
  sessionId: string | undefined,
  service: Service | null,
  apiBase: string,
  locale: string,
  fetchApi?: typeof fetch
) {
  if (!service || !apiBase) return reply(404);
  const id = orderResourceId(query.get('order'));
  const detail = query.has('order');
  const page = orderResourceId(query.get('page') ?? '1');
  const customerId = orderResourceId(query.get('customer'));
  if (
    query.getAll('order').length > 1 ||
    query.getAll('page').length > 1 ||
    query.getAll('customer').length > 1 ||
    (query.has('customer') && customerId === null) ||
    (detail && (id === null || query.has('page'))) ||
    page === null
  )
    return reply(404);

  const session = await restoreCustomerCredential(sessionId, service.client);
  if (session.kind === 'unavailable') return reply(502);
  if (session.kind !== 'customer') return reply(401);
  const {customer, accessToken, expiresAt} = session.credential;
  if (customerId !== null && customer.id !== customerId) return reply(401);

  const {request} = createLaravelHttp({
    base: apiBase,
    storefrontOrigin: service.origin,
    customerAccessToken: accessToken,
    locale,
    fetch: fetchApi
  });
  try {
    if (id !== null) {
      const order = orderFromApi(await request('/api/sales/orders/' + id, {}, 200));
      if (order.id !== id) return reply(502);
      return reply(200, {expiresAt, order: orderDetail(order)});
    }
    const history = await readOrderHistory(request, page, locale);
    return reply(200, {
      expiresAt,
      orders: history.orders.map(orderSummary),
      hasNext: history.hasNext === true
    });
  } catch (error) {
    if (error instanceof VendraApiError) {
      if (error.status === 401) return reply(401);
      if (detail && (error.status === 403 || error.status === 404)) return reply(404);
    }
    return reply(502);
  }
}
