// @ts-check

import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {integer, list, record, string} from '../../../platform/server/laravel/response-fields.mjs';
import {decodePurchasedOrderLine} from './order-line.js';

/** @param {unknown} value */
export function orderFromApi(value) {
  const data = record(value);
  const scheduledDeliveryDate =
    data.scheduledDeliveryDate == null ? null : string(data.scheduledDeliveryDate);
  if (scheduledDeliveryDate && !/^\d{4}-\d{2}-\d{2}$/.test(scheduledDeliveryDate))
    throw new VendraApiError('invalid-response');
  /** @satisfies {Omit<import('../../../platform/server/laravel/openapi.generated').OrderResource, 'lines'>} */
  const order = {
    id: integer(data.id),
    number: string(data.number),
    status: string(data.status),
    currencyCode: string(data.currencyCode),
    itemsAmount: integer(data.itemsAmount),
    deliveryAmount: integer(data.deliveryAmount),
    totalAmount: integer(data.totalAmount),
    placedAt: data.placedAt == null ? null : string(data.placedAt)
  };
  if (!order.number || !/^[A-Z]{3}$/.test(order.currencyCode))
    throw new VendraApiError('invalid-response');
  return {
    ...order,
    ...(scheduledDeliveryDate ? {scheduledDeliveryDate} : {}),
    lines: list(data.lines).map(value => {
      const line = decodePurchasedOrderLine(value);
      if (!line) throw new VendraApiError('invalid-response');
      return line;
    })
  };
}
