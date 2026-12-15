// @ts-check

import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {collection} from '../../../platform/server/laravel/response-fields.mjs';
import {orderFromApi} from './order-resource.mjs';

/**
 * @param {import('../../../platform/server/laravel-http.ts').LaravelHttp['request']} request
 * @param {number} page
 */
export async function readOrderHistory(request, page) {
  if (!Number.isSafeInteger(page) || page < 1) throw new RangeError('Invalid order history page');
  const {members, total} = collection(await request('/api/sales/orders?page=' + page));
  if (total < members.length) throw new VendraApiError('invalid-response');
  return {
    page,
    total,
    orders: members.map(orderFromApi)
  };
}
