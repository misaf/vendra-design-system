import {vfAssetBase} from '../environment.js';

type RequestOptions = {
  method?: 'GET' | 'PUT' | 'POST';
  body?: object;
  key?: string;
  signal?: AbortSignal;
};

export function requestCustomerOrdering(
  action: 'bag' | 'review' | 'place',
  {method = 'GET', body, key, signal}: RequestOptions = {}
) {
  return fetch(vfAssetBase() + 'api/customer-ordering/?action=' + action, {
    method,
    headers: {
      ...(body ? {'Content-Type': 'application/json'} : {}),
      ...(key ? {'Idempotency-Key': key} : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal
  });
}
