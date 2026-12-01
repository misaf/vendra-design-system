// @ts-check

import {VendraApiError} from './errors.mjs';
import {boolean, integer, list, record, string, translations} from './response-fields.mjs';

/** @param {unknown} value */
export function collection(value) {
  const data = record(value);
  const members = list(data.member ?? data['hydra:member']);
  const total = integer(data.totalItems ?? data['hydra:totalItems']);
  return {members, total};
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
