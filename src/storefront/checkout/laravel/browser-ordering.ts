import {
  restoreCustomerCredential,
  type browserCustomerSession
} from '../../../platform/server/browser-customer-session.ts';
import {isRecord, VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {createLaravelHttp} from '../../../platform/server/laravel-http.ts';
import {countBagItems} from '../../cart/laravel/bag-count.ts';

type Service = NonNullable<ReturnType<typeof browserCustomerSession>>;
const resources = {
  'GET:bag': '/api/storefront/bag',
  'GET:bag-count': '/api/storefront/bag',
  'PUT:bag': '/api/storefront/bag',
  'POST:review': '/api/storefront/checkout/review',
  'POST:place': '/api/storefront/checkout'
};

function reply(status: number, body?: unknown) {
  const headers = {'Cache-Control': 'private, no-store'};
  return body === undefined
    ? new Response(null, {status, headers})
    : Response.json(body, {status, headers});
}

export async function handleBrowserOrdering(
  incoming: Request,
  sessionId: string | undefined,
  service: Service | null,
  apiBase: string,
  fetchApi?: typeof fetch
) {
  if (!service || !apiBase) return reply(404);
  const action = new URL(incoming.url).searchParams.get('action') ?? '';
  const route = incoming.method + ':' + action;
  if (!Object.hasOwn(resources, route)) return reply(404);
  const write = incoming.method !== 'GET';
  if (write && incoming.headers.get('Origin') !== service.origin) return reply(403);
  if (write && incoming.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
    return reply(415);

  const session = await restoreCustomerCredential(sessionId, service.client);
  if (session.kind === 'unavailable') return reply(502);
  if (session.kind !== 'customer') return reply(401);
  const {customer, accessToken, expiresAt} = session.credential;

  const input: unknown = write ? await incoming.json().catch(() => null) : {};
  if (!isRecord(input)) return reply(422);
  const {customerId, ...payload} = input;
  if (write && customerId !== customer.id) return reply(401);

  const key = incoming.headers.get('Idempotency-Key');
  if (action === 'place' && (!key || !/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(key)))
    return reply(422);

  const {request} = createLaravelHttp({
    base: apiBase,
    storefrontOrigin: service.origin,
    customerAccessToken: accessToken,
    fetch: fetchApi
  });
  const status = action === 'place' ? 201 : 200;
  try {
    const data = await request(
      resources[route as keyof typeof resources],
      {
        method: incoming.method,
        headers: {
          Accept: 'application/json',
          ...(action === 'place' && key ? {'Idempotency-Key': key} : {})
        },
        body: write ? JSON.stringify(payload) : undefined
      },
      status
    );
    if (!isRecord(data)) return reply(502);
    if (action === 'bag-count') {
      const count = countBagItems(data.lines);
      return count === null ? reply(502) : reply(200, {count, expiresAt});
    }
    return reply(status, {...data, customerId: customer.id, expiresAt});
  } catch (error) {
    if (error instanceof VendraApiError) {
      if (error.status === 422) {
        const code = action === 'bag' ? 'bag' : (error.code ?? error.issues[0]?.field);
        return reply(422, {
          code: ['bag', 'delivery', 'gateway', 'review', 'key'].includes(code) ? code : 'invalid'
        });
      }
      if ([401, 403, 409, 429].includes(error.status ?? 0)) return reply(error.status!);
    }
    return reply(502);
  }
}
