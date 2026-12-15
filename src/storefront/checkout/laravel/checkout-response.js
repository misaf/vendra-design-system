import {decodePurchasedOrderLine} from '../../orders/laravel/order-line.js';

// Convert the API's online payment records for checkout (docs/API.md B3, B30).
// Where a payment gateway expects the browser, as the backend gives it: {url, method, fields}, with
// `method` GET or POST (Shaparak gateways take a POSTed form). null unless `url` is an http(s) address.
export const vfGatewayRedirect = value => {
  if (!value || typeof value.url !== 'string' || !/^https?:\/\//i.test(value.url)) return null;
  const fields =
    value.fields && typeof value.fields === 'object' && !Array.isArray(value.fields)
      ? Object.fromEntries(
          Object.entries(value.fields)
            .filter(([, field]) => field != null)
            .map(([name, field]) => [name, String(field)])
        )
      : {};
  const method = String(value.method || 'GET').toUpperCase() === 'POST' ? 'POST' : 'GET';
  if (method === 'POST') return {url: value.url, method, fields};
  // A GET form replaces its action's query with its fields, so a token in the URL's query (a
  // Zarinpal StartPay link) becomes a field too.
  const url = new URL(value.url);
  const query = Object.fromEntries(url.searchParams);
  url.search = '';
  return {url: url.href, method, fields: {...query, ...fields}};
};

// The created order from a Checkout result (POST /api/sales/checkout): its `number`, its totals as
// the storefront shows them and, for an online payment, where to send the browser (`payment`). The
// order may be the result itself or its `order`; parts the result doesn't carry are null.
export const vfCheckoutResultFromApi = result => {
  const order = (result && typeof result === 'object' && (result.order || result)) || {};
  if (typeof order.number !== 'string' || !order.number.trim()) {
    throw Object.assign(new Error('Checkout response is missing its order number'), {
      kind: 'invalid-response'
    });
  }
  const lines = Array.isArray(order.lines) ? order.lines.map(decodePurchasedOrderLine) : null;
  if (order.lines !== undefined && (!lines || lines.some(line => !line))) {
    throw Object.assign(new Error('Invalid order lines in checkout response'), {
      kind: 'invalid-response'
    });
  }
  const amounts = [order.itemsAmount, order.deliveryAmount, order.totalAmount];
  return {
    lines: lines?.filter(line => line !== null) ?? null,
    number: order.number,
    totals: amounts.every(Number.isFinite)
      ? {
          sub: order.itemsAmount,
          fee: order.deliveryAmount,
          discount: order.itemsAmount + order.deliveryAmount - order.totalAmount,
          total: order.totalAmount
        }
      : null,
    redirect: vfGatewayRedirect(
      result && (result.payment || (result.order && result.order.payment))
    )
  };
};
