import {
  restoreCustomerCredential,
  type browserCustomerSession
} from '../../../platform/server/browser-customer-session.ts';
import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {createLaravelHttp} from '../../../platform/server/laravel-http.ts';
import {readOrderHistory} from './order-history-resource.mjs';
import {orderFromApi} from './order-resource.mjs';
import {decodeOrderDetail, decodeOrderSummary, orderResourceId} from '../order-contract.ts';
export {orderResourceId} from '../order-contract.ts';

type Service = NonNullable<ReturnType<typeof browserCustomerSession>>;
type Order = ReturnType<typeof orderFromApi>;

function reply(status: number, body?: unknown) {
  const headers = {'Cache-Control': 'private, no-store'};
  return body === undefined
    ? new Response(null, {status, headers})
    : Response.json(body, {status, headers});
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
      const detail = decodeOrderDetail(orderDetail(order));
      return detail ? reply(200, {customerId: customer.id, expiresAt, order: detail}) : reply(502);
    }
    const history = await readOrderHistory(request, page, locale);
    const orders = history.orders.map(order => decodeOrderSummary(orderSummary(order)));
    if (
      orders.some(order => !order) ||
      new Set(orders.map(order => order?.id)).size !== orders.length
    )
      return reply(502);
    return reply(200, {
      customerId: customer.id,
      expiresAt,
      orders,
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
