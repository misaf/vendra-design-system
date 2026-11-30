// @ts-check

import {decodeLineConfiguration} from '../../../storefront/cart/laravel/selection-metadata.js';
import {decodePurchasedOrderLine} from '../../../storefront/orders/laravel/order-line.js';
import {VendraApiError} from './errors.mjs';
import {boolean, integer, list, record, string, translations} from './response-fields.mjs';

/** @param {unknown} value */
export function collection(value) {
  const data = record(value);
  const members = list(data.member ?? data['hydra:member']);
  const total = integer(data.totalItems ?? data['hydra:totalItems']);
  return {members, total};
}

/**
 * @param {unknown} value
 * @returns {import('../../../storefront/cart/selection.js').CartSelection}
 */
function decodeCartSelection(value) {
  const data = record(value);
  return {
    id: integer(data.id),
    sellableType: string(data.sellableType),
    sellableId: integer(data.sellableId),
    quantity: integer(data.quantity),
    ...decodeLineConfiguration(data.metadata)
  };
}

/** @param {unknown} value */
export function cartFromApi(value) {
  const data = record(value);
  /** @satisfies {Omit<import('./openapi.generated').CartResource, 'lines'>} */
  const cart = {
    id: integer(data.id),
    token: string(data.token),
    expiresAt: data.expiresAt == null ? null : string(data.expiresAt)
  };
  return {...cart, lines: list(data.lines).map(decodeCartSelection)};
}

/** @param {unknown} value */
export function quoteFromApi(value) {
  // The export describes the input here. The QuotedDelivery response has no reusable quote ID.
  const data = record(value);
  if (typeof data.distanceKm !== 'number' || !Number.isFinite(data.distanceKm)) {
    throw new VendraApiError('invalid-response');
  }
  return {
    zoneId: data.zoneId == null ? null : integer(data.zoneId),
    distanceKm: data.distanceKm,
    feeAmount: integer(data.feeAmount),
    currencyCode: string(data.currencyCode),
    requiresManualQuote: boolean(data.requiresQuote)
  };
}

/** @param {unknown} value @returns {import('./openapi.generated').ScheduleResource} */
export function scheduleFromApi(value) {
  const data = record(value);
  return {
    dates: list(data.dates).map(string),
    slots: list(data.slots).map(value => {
      const slot = record(value);
      return {
        id: integer(slot.id),
        name: translations(slot.name),
        startsAt: string(slot.startsAt),
        endsAt: string(slot.endsAt)
      };
    })
  };
}

/** @param {unknown} value */
export function orderFromApi(value) {
  const data = record(value);
  /** @satisfies {Omit<import('./openapi.generated').OrderResource, 'lines'>} */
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
  if (!order.number) throw new VendraApiError('invalid-response');
  return {
    ...order,
    lines: list(data.lines).map(value => {
      const line = decodePurchasedOrderLine(value);
      if (!line) throw new VendraApiError('invalid-response');
      return line;
    })
  };
}
