import {createCustomerSessionClient} from './laravel/customer-session.ts';
import {isRecord, VendraApiError} from './laravel/errors.mjs';

export const customerSessionCookie = '__Host-vendra-customer-session';
const validId = /^[a-f0-9]{64}$/;
const cookieAttributes = 'Path=/; Secure; HttpOnly; SameSite=Lax';
const expiredCookie = customerSessionCookie + '=; Max-Age=0; ' + cookieAttributes;

export function browserCustomerSession() {
  const configuredOrigin = process.env.VF_ORIGIN?.trim();
  if (!configuredOrigin || !process.env.VF_API_BASE || !process.env.VF_BFF_SECRET) return null;
  try {
    return {origin: new URL(configuredOrigin).origin, client: createCustomerSessionClient()};
  } catch {
    return null;
  }
}

type SessionService = NonNullable<ReturnType<typeof browserCustomerSession>>;

export async function restoreCustomerCredential(
  id: string | undefined,
  client: SessionService['client']
) {
  if (id === undefined) return {kind: 'guest'} as const;
  if (!validId.test(id)) return {kind: 'rejected'} as const;
  try {
    const credential = await client.restore(id);
    return Date.parse(credential.expiresAt) > Date.now()
      ? ({kind: 'customer', credential} as const)
      : ({kind: 'rejected'} as const);
  } catch (error) {
    return error instanceof VendraApiError && error.status === 401
      ? ({kind: 'rejected'} as const)
      : ({kind: 'unavailable'} as const);
  }
}

export async function restoreBrowserCustomer(
  id: string | undefined,
  client: SessionService['client']
) {
  const result = await restoreCustomerCredential(id, client);
  return result.kind === 'customer'
    ? ({kind: 'customer', customer: result.credential.customer} as const)
    : result;
}

function reply(status: number, cookie?: string) {
  const headers = new Headers({'Cache-Control': 'private, no-store'});
  if (cookie) headers.set('Set-Cookie', cookie);
  return new Response(null, {status, headers});
}

export async function handleBrowserCustomerSession(
  request: Request,
  id: string | undefined,
  service: SessionService | null
) {
  if (!service) return reply(404);
  const {client, origin} = service;

  if (request.method === 'GET') {
    const identity = new URL(request.url).searchParams.get('identity') === '1';
    if (identity) {
      const requestOrigin = request.headers.get('Origin');
      if (
        (requestOrigin && requestOrigin !== origin) ||
        request.headers.get('Sec-Fetch-Site') === 'cross-site'
      )
        return reply(403);
      const result = await restoreCustomerCredential(id, client);
      if (result.kind === 'unavailable') return reply(502);
      if (result.kind !== 'customer')
        return reply(401, result.kind === 'rejected' ? expiredCookie : undefined);
      const {customer, expiresAt} = result.credential;
      return Response.json(
        {id: customer.id, email: customer.email, expiresAt},
        {headers: {'Cache-Control': 'private, no-store'}}
      );
    }
    const result = await restoreBrowserCustomer(id, client);
    return result.kind === 'unavailable'
      ? reply(502)
      : reply(204, result.kind === 'rejected' ? expiredCookie : undefined);
  }

  if (request.headers.get('Origin') !== origin) return reply(403);

  try {
    if (request.method === 'DELETE') {
      const type = request.headers.get('Content-Type')?.split(';')[0].trim();
      if (request.body !== null || type) {
        if (type !== 'application/json') return reply(415);
        const input: unknown = await request.json().catch(() => null);
        if (
          !isRecord(input) ||
          typeof input.customerId !== 'number' ||
          !Number.isSafeInteger(input.customerId) ||
          input.customerId <= 0
        )
          return reply(422);
        const result = await restoreCustomerCredential(id, client);
        if (result.kind === 'unavailable') return reply(502);
        if (result.kind !== 'customer') return reply(204, expiredCookie);
        if (result.credential.customer.id !== input.customerId) return reply(409);
      }
      if (id && validId.test(id)) await client.revoke(id);
      return reply(204, expiredCookie);
    }

    if (request.headers.get('Content-Type')?.split(';')[0].trim() !== 'application/json')
      return reply(415);
    const input: unknown = await request.json().catch(() => null);
    const email = isRecord(input) && typeof input.email === 'string' ? input.email.trim() : '';
    const password = isRecord(input) && typeof input.password === 'string' ? input.password : '';
    if (!email || email.length > 255 || !password || password.length > 1024) return reply(422);

    const session = await client.create({email, password});
    const expires = new Date(session.expiresAt);
    try {
      if (expires.getTime() <= Date.now()) throw new Error('Expired storefront session');
      if (id && id !== session.sessionId && validId.test(id)) await client.revoke(id);
    } catch (error) {
      await client.revoke(session.sessionId).catch(() => undefined);
      throw error;
    }
    return reply(
      204,
      customerSessionCookie +
        '=' +
        session.sessionId +
        '; Expires=' +
        expires.toUTCString() +
        '; ' +
        cookieAttributes
    );
  } catch (error) {
    const status = error instanceof VendraApiError ? error.status : null;
    return reply(
      request.method === 'POST' && (status === 401 || status === 422 || status === 429)
        ? status
        : 502
    );
  }
}
