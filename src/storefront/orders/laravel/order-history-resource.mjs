// @ts-check

import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {collection} from '../../../platform/server/laravel/response-fields.mjs';
import {liveOrderStatus} from '../order-status.js';
import {orderFromApi} from './order-resource.mjs';

/**
 * @param {import('../../../platform/server/laravel-http.ts').LaravelHttp['request']} request
 * @param {number} page
 * @param {string} [locale]
 */
export async function readOrderHistory(request, page, locale) {
  if (!Number.isSafeInteger(page) || page < 1) throw new RangeError('Invalid order history page');
  const {members, total} = collection(await request('/api/sales/orders?page=' + page));
  if (total < members.length) throw new VendraApiError('invalid-response');
  return {
    page,
    total,
    orders: members.map(member => {
      const order = orderFromApi(member);
      return {...order, statusLabel: liveOrderStatus(order.status, locale)};
    })
  };
}
