// @ts-check

import {isRecord, VendraApiError} from '../../../platform/server/laravel/errors.mjs';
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
  const response = await request('/api/sales/orders?page=' + page);
  const {members, total} = collection(response);
  const data = /** @type {Record<string, unknown>} */ (response);
  const view = data.view ?? data['hydra:view'];
  const next = isRecord(view) ? (view.next ?? view['hydra:next']) : undefined;
  if (total < members.length) throw new VendraApiError('invalid-response');
  return {
    page,
    total,
    ...(typeof next === 'string' && next ? {hasNext: true} : {}),
    orders: members.map(member => {
      const order = orderFromApi(member);
      return {...order, statusLabel: liveOrderStatus(order.status, locale)};
    })
  };
}
