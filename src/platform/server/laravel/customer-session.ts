import {createLaravelHttp} from '../laravel-http.ts';
import {isRecord, VendraApiError} from './errors.mjs';

const sessionPath = '/api/customers/session';
const validSessionId = /^[0-9a-f]{64}$/;

export function createCustomerSessionClient(fetchApi: typeof fetch = fetch) {
  const base = process.env.VF_API_BASE?.trim();
  const originValue = process.env.VF_ORIGIN?.trim();
  const secret = process.env.VF_BFF_SECRET;

  if (!base || !originValue || !secret || !validSessionId.test(secret))
    throw new Error('Missing storefront customer session configuration');

  const backend = new URL(base);
  const origin = new URL(originValue);
  if (
    backend.protocol !== 'https:' ||
    origin.protocol !== 'https:' ||
    origin.username ||
    origin.password
  )
    throw new Error('Storefront customer sessions require HTTPS deployment URLs');

  const api = createLaravelHttp({base, storefrontOrigin: origin.origin, fetch: fetchApi});
  const headers = {Accept: 'application/json', Authorization: 'Bearer ' + secret};

  function requestSession(
    path: string,
    method: 'POST' | 'DELETE',
    sessionId: string,
    status: 200 | 204
  ) {
    if (!validSessionId.test(sessionId)) throw new TypeError('Invalid storefront session ID');
    return api.request(path, {method, headers, body: JSON.stringify({sessionId})}, status);
  }

  return {
    async create({email, password}: {email: string; password: string}) {
      const result = await api.request(
        sessionPath,
        {method: 'POST', headers, body: JSON.stringify({email, password})},
        201
      );

      if (
        !isRecord(result) ||
        typeof result.sessionId !== 'string' ||
        !validSessionId.test(result.sessionId) ||
        typeof result.expiresAt !== 'string' ||
        !Number.isFinite(Date.parse(result.expiresAt))
      ) {
        throw new VendraApiError('invalid-response', 201);
      }
      return {sessionId: result.sessionId, expiresAt: result.expiresAt};
    },
    async restore(sessionId: string) {
      const result = await requestSession(sessionPath + '/restore', 'POST', sessionId, 200);

      if (
        !isRecord(result) ||
        typeof result.accessToken !== 'string' ||
        !result.accessToken ||
        typeof result.expiresAt !== 'string' ||
        !Number.isFinite(Date.parse(result.expiresAt)) ||
        !isRecord(result.customer) ||
        typeof result.customer.id !== 'number' ||
        !Number.isSafeInteger(result.customer.id) ||
        result.customer.id <= 0 ||
        typeof result.customer.email !== 'string' ||
        !result.customer.email.trim()
      ) {
        throw new VendraApiError('invalid-response', 200);
      }
      return {
        accessToken: result.accessToken,
        expiresAt: result.expiresAt,
        customer: {id: result.customer.id, email: result.customer.email}
      };
    },
    async revoke(sessionId: string) {
      await requestSession(sessionPath + '/bff', 'DELETE', sessionId, 204);
    }
  };
}
