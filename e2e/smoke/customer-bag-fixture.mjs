import {randomBytes} from 'node:crypto';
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
const allCustomers = [...customerBags, ...purchaseCustomers, ...accountCustomers];
const sessions = new Map(
  [...customerBags, ...purchaseCustomers].map(customer => [
    customer.sessionId,
    {customer, expiresAt: new Date(Date.now() + 3600000).toISOString()}
  ])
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
  if (path === '/store/api/sales/orders' && request.method === 'GET') {
    const customer = allCustomers.find(customer => bearer === 'Bearer ' + credential(customer));
    if (!customer) return json(401, {});
    const orders = accountCustomers.includes(customer)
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
                name: 'Garden roses',
                quantity: 1,
                unitAmount: 240000,
                lineAmount: 240000
              }
            ]
          }
        ]
      : [];
    return json(200, {member: orders, totalItems: orders.length});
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
    if (accountCustomers.includes(customer))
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
