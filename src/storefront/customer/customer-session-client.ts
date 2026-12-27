import type {Credentials, CustomerAccess, CustomerActionResult} from './customer-contract.ts';
import {decodeCustomerIdentity} from './customer-validation.ts';

export async function readCustomerIdentity(
  endpoint: string,
  signal: AbortSignal,
  fetchApi: typeof fetch = fetch
): Promise<CustomerAccess> {
  try {
    const response = await fetchApi(endpoint + '?identity=1', {
      cache: 'no-store',
      redirect: 'error',
      signal
    });
    if (response.status === 401) return {kind: 'guest'};
    if (response.status !== 200) return {kind: 'unavailable'};
    const identity = decodeCustomerIdentity(await response.json());
    return identity
      ? {
          kind: 'customer',
          customer: {id: identity.id, email: identity.email},
          expiresAt: identity.expiresAt
        }
      : {kind: 'unavailable'};
  } catch {
    return {kind: 'unavailable'};
  }
}
export async function customerSessionAction(
  endpoint: string,
  method: 'POST' | 'DELETE',
  input: Credentials | {customerId: number},
  fetchApi: typeof fetch = fetch
): Promise<CustomerActionResult> {
  try {
    const response = await fetchApi(endpoint, {
      method,
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(input),
      cache: 'no-store',
      redirect: 'error'
    });
    if (response.status === 204) return {kind: 'accepted'};
    if (response.status === 429) return {kind: 'limited'};
    if (method === 'POST' && [401, 422].includes(response.status)) return {kind: 'invalid'};
    if (method === 'DELETE' && response.status === 409) return {kind: 'changed'};
  } catch {
    /* No confirmation until the BFF accepts the action. */
  }
  return {kind: 'unavailable'};
}
