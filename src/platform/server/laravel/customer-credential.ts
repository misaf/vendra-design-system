import {createLaravelHttp} from '../laravel-http.ts';
import {isRecord, VendraApiError} from './errors.mjs';

export async function issueCustomerCredential(
  {email, password}: {email: string; password: string},
  fetchApi: typeof fetch = fetch
) {
  const base = process.env.VF_API_BASE?.trim();
  const originValue = process.env.VF_ORIGIN?.trim();
  const secret = process.env.VF_BFF_SECRET;

  if (!base || !originValue || !secret || !/^[0-9a-f]{64}$/.test(secret))
    throw new Error('Missing storefront credential issuer configuration');

  const backend = new URL(base);
  const origin = new URL(originValue);
  if (
    backend.protocol !== 'https:' ||
    origin.protocol !== 'https:' ||
    origin.username ||
    origin.password
  )
    throw new Error('Storefront credential issuance requires HTTPS deployment URLs');

  const api = createLaravelHttp({base, storefrontOrigin: origin.origin, fetch: fetchApi});
  const result = await api.request(
    '/api/customers/session',
    {
      method: 'POST',
      headers: {Accept: 'application/json', Authorization: 'Bearer ' + secret},
      body: JSON.stringify({email, password})
    },
    201
  );

  if (
    !isRecord(result) ||
    typeof result.accessToken !== 'string' ||
    !result.accessToken ||
    typeof result.expiresAt !== 'string' ||
    !Number.isFinite(Date.parse(result.expiresAt))
  ) {
    throw new VendraApiError('invalid-response', 201);
  }
  return {accessToken: result.accessToken, expiresAt: result.expiresAt};
}
