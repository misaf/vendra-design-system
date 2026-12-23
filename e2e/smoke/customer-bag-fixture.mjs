export const customerBags = [
  {id: 101, sessionId: 'a'.repeat(64), item: 'Orchids for the first customer', quantity: 2},
  {id: 102, sessionId: 'b'.repeat(64), item: 'Tulips for the second customer', quantity: 5}
];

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
    const customer = customerBags.find(customer => customer.sessionId === sessionId);
    if (!customer) return json(401, {});
    return json(200, {
      customer: {id: customer.id, email: `customer-${customer.id}@example.com`},
      accessToken: credential(customer),
      expiresAt: new Date(Date.now() + 3600000).toISOString()
    });
  }

  if (request.method === 'GET' && path === '/store/api/storefront/bag') {
    const customer = customerBags.find(customer => bearer === 'Bearer ' + credential(customer));
    if (!customer) return json(401, {});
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
