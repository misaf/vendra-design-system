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
const allCustomers = [...customerBags, ...purchaseCustomers];

const credential = customer => 'fixture-customer-' + customer.id;

export async function serveCustomerBag(request, response, path, secret) {
  function json(status, body) {
    response.writeHead(status, {'Content-Type': 'application/json', 'Cache-Control': 'no-store'});
    response.end(JSON.stringify(body));
  }

  if (request.headers.origin !== 'https://rosehouse.example.test') return json(403, {});
  const bearer = request.headers.authorization;
  if (request.method === 'POST' && path === '/store/api/customers/session/restore') {
    if (bearer !== 'Bearer ' + secret) return json(401, {});
    let body = '';
    for await (const chunk of request) body += chunk;
    const {sessionId} = JSON.parse(body);
    const customer = allCustomers.find(customer => customer.sessionId === sessionId);
    if (!customer) return json(401, {});
    return json(200, {
      customer: {id: customer.id, email: `customer-${customer.id}@example.com`},
      accessToken: credential(customer),
      expiresAt: new Date(Date.now() + 3600000).toISOString()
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
