import {randomBytes, randomUUID} from 'node:crypto';
export const customerBags = [
  {id: 101, sessionId: 'a'.repeat(64), item: 'Orchids for the first customer', quantity: 2},
  {id: 102, sessionId: 'b'.repeat(64), item: 'Tulips for the second customer', quantity: 5}
];

export const purchaseCustomers = [
  {id: 103, sessionId: 'd'.repeat(64)},
  {id: 104, sessionId: 'e'.repeat(64)}
];
const purchaseLines = new Map();
const savedItems = new Map();
export const accountCustomers = [
  {id: 105, email: 'customer-105@example.com'},
  {id: 106, email: 'customer-106@example.com'}
];
export const orderingCustomers = [
  {id: 107, sessionId: '1'.repeat(64)},
  {id: 108, sessionId: '2'.repeat(64)},
  {id: 109, sessionId: '3'.repeat(64), disabled: true},
  {id: 110, sessionId: '4'.repeat(64)},
  {id: 114, sessionId: '8'.repeat(64)}
];
const orderingBags = new Map(
  orderingCustomers.map(customer => [
    customer.id,
    {
      productId: 71,
      quantity: 1,
      name: {en: 'Garden roses', fa: 'رزهای باغی'},
      unitAmount: 250000
    }
  ])
);
const reviews = new Map();
const deliveryFees = new Map();
const ordersPlaced = new Map();
export const historyCustomers = [
  {id: 111, sessionId: '5'.repeat(64)},
  {id: 112, sessionId: '6'.repeat(64)},
  {id: 113, sessionId: '7'.repeat(64), empty: true}
];
const allCustomers = [
  ...customerBags,
  ...purchaseCustomers,
  ...accountCustomers,
  ...orderingCustomers,
  ...historyCustomers
];
const sessions = new Map(
  [...customerBags, ...purchaseCustomers, ...orderingCustomers, ...historyCustomers].map(
    customer => [
      customer.sessionId,
      {customer, expiresAt: new Date(Date.now() + 3600000).toISOString()}
    ]
  )
);
const revokeFailures = new Set();
const failedRemovals = new Set();
const expiredSession = 'f'.repeat(64);
sessions.set(expiredSession, {customer: accountCustomers[0], expiresAt: '2000-01-01T00:00:00Z'});

const credential = customer => 'fixture-customer-' + customer.id;

export async function serveCustomerBag(request, response, path, secret) {
  function json(status, body) {
    response.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
    response.end(JSON.stringify(body));
  }

  if (request.headers.origin !== 'https://rosehouse.example.test') return json(403, {});
  const bearer = request.headers.authorization;
  if (path === '/store/api/customers/session' && request.method === 'POST') {
    if (bearer !== 'Bearer ' + secret) return json(401, {});
    let body = '';
    for await (const chunk of request) body += chunk;
    const {email, password} = JSON.parse(body);
    const customer = accountCustomers.find(customer => customer.email === email);
    if (password === 'limited') return json(429, {});
    if (password === 'outage') return json(503, {});
    if (!customer || password !== 'fixture password') return json(401, {});
    const sessionId = randomBytes(32).toString('hex');
    const expiresAt = new Date(Date.now() + 3600000).toISOString();
    sessions.set(sessionId, {customer, expiresAt});
    revokeFailures.add(sessionId);
    return json(201, {sessionId, expiresAt});
  }
  if (path === '/store/api/customers/session/bff' && request.method === 'DELETE') {
    if (bearer !== 'Bearer ' + secret) return json(401, {});
    let body = '';
    for await (const chunk of request) body += chunk;
    const {sessionId} = JSON.parse(body);
    if (revokeFailures.delete(sessionId)) return json(503, {});
    sessions.delete(sessionId);
    return response.writeHead(204).end();
  }
  if (request.method === 'POST' && path === '/store/api/customers/session/restore') {
    if (bearer !== 'Bearer ' + secret) return json(401, {});
    let body = '';
    for await (const chunk of request) body += chunk;
    const {sessionId} = JSON.parse(body);
    const session = sessions.get(sessionId);
    if (!session) return json(401, {});
    const {customer, expiresAt} = session;
    return json(200, {
      customer: {id: customer.id, email: `customer-${customer.id}@example.com`},
      accessToken: credential(customer),
      expiresAt
    });
  }
  if (
    (path === '/store/api/sales/orders' || path.startsWith('/store/api/sales/orders/')) &&
    request.method === 'GET'
  ) {
    const customer = allCustomers.find(customer => bearer === 'Bearer ' + credential(customer));
    if (!customer) return json(401, {});
    const lang = request.headers['accept-language'] === 'fa' ? 'fa' : 'en';
    const orders = historyCustomers.includes(customer)
      ? customer.empty
        ? []
        : ['pending', 'confirmed', 'completed', 'cancelled', 'future-status'].map(
            (status, index) => ({
              id: customer.id * 10 + 5 - index,
              number: 'ORD-HISTORY-' + customer.id + '-' + index,
              status,
              currencyCode: 'IRT',
              itemsAmount: 240000,
              deliveryAmount: 10000,
              totalAmount: 250000,
              placedAt: '2026-12-20T00:00:00Z',
              scheduledDeliveryDate: index === 2 ? '2026-12-22' : null,
              lines: [
                {
                  id: 1,
                  sellableType: 'product',
                  sellableId: 71,
                  name: lang === 'fa' ? 'رزهای باغی' : 'Garden roses',
                  quantity: 1,
                  unitAmount: 240000,
                  lineAmount: 240000
                }
              ],
              recipientName: 'Private recipient',
              paymentReference: 'Private reference',
              cardMessage: 'Private message'
            })
          )
      : accountCustomers.includes(customer)
        ? [
            {
              id: customer.id,
              number: 'ORD-FIXTURE-' + customer.id,
              status: 'pending',
              currencyCode: 'IRT',
              itemsAmount: 240000,
              deliveryAmount: 10000,
              totalAmount: 250000,
              placedAt: '2026-12-20T00:00:00Z',
              lines: [
                {
                  id: 1,
                  sellableType: 'product',
                  sellableId: 71,
                  name: lang === 'fa' ? 'رزهای باغی' : 'Garden roses',
                  quantity: 1,
                  unitAmount: 240000,
                  lineAmount: 240000
                }
              ]
            }
          ]
        : [...ordersPlaced.entries()]
            .filter(([key]) => reviews.get(key).customer === customer.id)
            .map(([key, order]) => {
              const {quote} = reviews.get(key);
              return {
                ...order,
                status: 'pending',
                placedAt: '2026-12-20T00:00:00Z',
                itemsAmount: quote.linesAmount,
                deliveryAmount: quote.deliveryAmount,
                lines: quote.lines.map(line => ({
                  id: line.productId,
                  sellableId: line.productId,
                  sellableType: 'product',
                  name: line.name[lang],
                  quantity: line.quantity,
                  unitAmount: line.unitAmount,
                  lineAmount: line.quantity * line.unitAmount
                }))
              };
            });
    if (path !== '/store/api/sales/orders') {
      const order = orders.find(item => path.endsWith('/' + item.id));
      return order ? json(200, order) : json(404, {});
    }
    const page = Number(
      new URL(request.url, 'https://fixture.test').searchParams.get('page') ?? '1'
    );
    const pageSize = 3;
    const start = (page - 1) * pageSize;
    return json(200, {
      member: orders.slice(start, start + pageSize),
      totalItems: orders.length,
      ...(start + pageSize < orders.length
        ? {view: {next: '/api/sales/orders?page=' + (page + 1)}}
        : {})
    });
  }

  if (
    path === '/store/api/customers/wishlists' ||
    path.startsWith('/store/api/customers/saved-items')
  ) {
    const customer = allCustomers.find(customer => bearer === 'Bearer ' + credential(customer));
    if (!customer) return json(401, {});
    const id = customer.id * 1000 + 71;
    if (path === '/store/api/customers/wishlists' && request.method === 'GET')
      return json(200, {
        member: [
          {isDefault: true, items: savedItems.has(customer.id) ? [savedItems.get(customer.id)] : []}
        ]
      });
    if (path === '/store/api/customers/saved-items' && request.method === 'POST') {
      let body = '';
      for await (const chunk of request) body += chunk;
      const item = JSON.parse(body);
      if (item.sellableType !== 'product' || item.sellableId !== 71) return json(422, {});
      const saved = {id, sellableId: 71, sellableType: 'product'};
      savedItems.set(customer.id, saved);
      return json(200, {items: [saved]});
    }
    if (path === '/store/api/customers/saved-items/' + id && request.method === 'DELETE') {
      if (accountCustomers.includes(customer) && !failedRemovals.has(customer.id)) {
        failedRemovals.add(customer.id);
        return json(503, {});
      }
      savedItems.delete(customer.id);
      return response.writeHead(204).end();
    }
    return json(405, {});
  }

  if (path.startsWith('/store/api/storefront/')) {
    const customer = orderingCustomers.find(item => bearer === 'Bearer ' + credential(item));
    if (customer) {
      const currentBag = () => {
        const line = orderingBags.get(customer.id);
        return {
          lines: line ? [line] : [],
          currencyCode: 'IRT',
          linesAmount: line ? line.quantity * line.unitAmount : 0,
          bankTransfer: !customer.disabled
        };
      };
      const refuse = propertyPath => json(422, {code: propertyPath});
      let body = '';
      for await (const chunk of request) body += chunk;
      const input = body ? JSON.parse(body) : {};
      if (path.endsWith('/bag')) {
        if (request.method === 'PUT') {
          const line = orderingBags.get(customer.id);
          if (
            !line ||
            input.productId !== 71 ||
            !Number.isInteger(input.quantity) ||
            input.quantity < 0 ||
            input.quantity > 2
          )
            return json(422, {message: 'Invalid', errors: {productId: ['Stock changed']}});
          if (input.quantity === 0) orderingBags.delete(customer.id);
          else
            orderingBags.set(customer.id, {...line, quantity: input.quantity, unitAmount: 260000});
        }
        return json(200, currentBag());
      }
      if (path.endsWith('/review')) {
        if (customer.disabled) return refuse('gateway');
        if (input.latitude !== 29.59 || input.longitude !== 52.58) return refuse('delivery');
        if (!input.recipientName || !currentBag().lines.length) return refuse('bag');
        const key = randomUUID();
        const bag = currentBag();
        const deliveryAmount = deliveryFees.get(customer.id) ?? 10000;
        const quote = {
          review: randomBytes(32).toString('hex'),
          key,
          lines: bag.lines,
          currencyCode: bag.currencyCode,
          linesAmount: bag.linesAmount,
          deliveryAmount,
          totalAmount: bag.linesAmount + deliveryAmount,
          paymentName: {en: 'Bank transfer', fa: 'انتقال بانکی'}
        };
        // Fixture triggers model the same changed-quote and expiry checks as Laravel.
        reviews.set(key, {
          customer: customer.id,
          quote,
          expiresAt:
            input.paymentReference === 'EXPIRED-FIXTURE' ? Date.now() - 1 : Date.now() + 900000
        });
        if (input.paymentReference === 'FEE-CHANGED-FIXTURE')
          deliveryFees.set(customer.id, deliveryAmount + 5000);
        return json(200, quote);
      }
      if (path.endsWith('/checkout')) {
        const key = request.headers['idempotency-key'];
        const review = reviews.get(key);
        if (!review || review.customer !== customer.id || review.quote.review !== input.review)
          return refuse('review');
        const existing = ordersPlaced.get(key);
        if (existing) return json(201, {order: existing});
        if (
          review.expiresAt <= Date.now() ||
          review.quote.deliveryAmount !== (deliveryFees.get(customer.id) ?? 10000) ||
          review.quote.linesAmount !== currentBag().linesAmount
        )
          return refuse('review');
        const order = {
          id: customer.id,
          number: 'ORD-OFFLINE-' + customer.id,
          currencyCode: 'IRT',
          totalAmount: review.quote.totalAmount
        };
        ordersPlaced.set(key, order);
        orderingBags.delete(customer.id);
        return json(201, {order});
      }
    }
  }

  if (path === '/store/api/storefront/bag') {
    const customer = allCustomers.find(customer => bearer === 'Bearer ' + credential(customer));
    if (!customer) return json(401, {});
    if (purchaseCustomers.includes(customer)) {
      if (request.method === 'PUT') {
        let body = '';
        for await (const chunk of request) body += chunk;
        const {productId, quantity, add} = JSON.parse(body);
        if (
          productId !== 71 ||
          add !== true ||
          !Number.isSafeInteger(quantity) ||
          quantity < 1 ||
          quantity > 3
        )
          return json(422, {violations: [{propertyPath: 'quantity', message: 'Stock changed'}]});
        if (!purchaseLines.has(customer.id))
          purchaseLines.set(customer.id, {
            productId,
            quantity,
            name: {en: 'Garden roses', fa: 'رزهای باغی'},
            unitAmount: 250000
          });
      } else if (request.method !== 'GET') return json(405, {});
      const line = purchaseLines.get(customer.id);
      return json(200, {
        lines: line ? [line] : [],
        currencyCode: 'IRT',
        linesAmount: line ? line.quantity * line.unitAmount : 0,
        bankTransfer: true
      });
    }
    if (request.method !== 'GET') return json(405, {});
    if (accountCustomers.includes(customer) || historyCustomers.includes(customer))
      return json(200, {lines: [], currencyCode: 'IRT', linesAmount: 0, bankTransfer: true});
    return json(200, {
      lines: [
        {
          productId: customer.id,
          name: {en: customer.item},
          quantity: customer.quantity,
          unitAmount: 12500
        }
      ],
      currencyCode: 'IRR',
      linesAmount: 12500 * customer.quantity,
      bankTransfer: true
    });
  }
  return json(405, {});
}
