// @ts-check

import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {
  boolean,
  integer,
  list,
  record,
  string,
  translations
} from '../../../platform/server/laravel/response-fields.mjs';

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

/** @param {unknown} value @returns {import('../../../platform/server/laravel/openapi.generated').ScheduleResource} */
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
