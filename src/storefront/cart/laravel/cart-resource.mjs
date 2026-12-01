// @ts-check

import {integer, list, record, string} from '../../../platform/server/laravel/response-fields.mjs';
import {decodeLineConfiguration} from './selection-metadata.js';

/**
 * @param {unknown} value
 * @returns {import('../selection.js').CartSelection}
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
  /** @satisfies {Omit<import('../../../platform/server/laravel/openapi.generated').CartResource, 'lines'>} */
  const cart = {
    id: integer(data.id),
    token: string(data.token),
    expiresAt: data.expiresAt == null ? null : string(data.expiresAt)
  };
  return {...cart, lines: list(data.lines).map(decodeCartSelection)};
}
