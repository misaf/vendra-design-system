import {
  restoreCustomerCredential,
  type browserCustomerSession
} from '../../../platform/server/browser-customer-session.ts';
import {isRecord, VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {createCustomerWishlist} from './wishlist.mjs';

type Service = NonNullable<ReturnType<typeof browserCustomerSession>>;
type Items = Array<{id: number; sellableId: number}>;

function reply(status: number, body?: unknown) {
  const headers = {'Cache-Control': 'private, no-store'};
  return body === undefined
    ? new Response(null, {status, headers})
    : Response.json(body, {status, headers});
}

function positiveId(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0;
}

export async function handleBrowserWishlist(
  request: Request,
  id: string | undefined,
  service: Service | null,
  apiBase: string,
  readProducts?: (items: Items) => Promise<unknown>
) {
  if (!service || !apiBase) return reply(404);
  const read = request.method === 'GET';
  if (!read && request.headers.get('Origin') !== service.origin) return reply(403);
  if (!read && request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
    return reply(415);
  const input: unknown = read ? null : await request.json().catch(() => null);
  const save = request.method === 'POST';
  const itemId = isRecord(input) ? input[save ? 'productId' : 'savedItemId'] : null;
  if (!read && (!isRecord(input) || !positiveId(input.customerId) || !positiveId(itemId)))
    return reply(422);

  const session = await restoreCustomerCredential(id, service.client);
  if (session.kind === 'unavailable') return reply(502);
  if (session.kind !== 'customer') return reply(401);
  const {customer, accessToken, expiresAt} = session.credential;
  if (!read && isRecord(input) && input.customerId !== customer.id) return reply(409);

  try {
    const wishlist = createCustomerWishlist({
      base: apiBase,
      storefrontOrigin: service.origin,
      customerAccessToken: accessToken
    });
    if (read) {
      const items = (await wishlist.listProducts()).map(({id, sellableId}) => ({id, sellableId}));
      const products = readProducts ? await readProducts(items) : undefined;
      return reply(200, {customerId: customer.id, expiresAt, items, products});
    }
    if (save && positiveId(itemId)) {
      const {id, sellableId} = await wishlist.saveProduct(itemId);
      return reply(200, {id, sellableId});
    }
    if (!positiveId(itemId)) return reply(422);
    await wishlist.removeProduct(itemId);
    return reply(204);
  } catch (error) {
    const status = error instanceof VendraApiError ? error.status : null;
    return reply(status === 401 || status === 422 || status === 429 ? status : 502);
  }
}
