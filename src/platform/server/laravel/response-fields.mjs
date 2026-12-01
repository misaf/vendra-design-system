// @ts-check

import {isRecord, VendraApiError} from './errors.mjs';

/** @param {unknown} value */
export function record(value) {
  if (!isRecord(value)) throw new VendraApiError('invalid-response');
  return value;
}

/** @param {unknown} value */
export function list(value) {
  if (!Array.isArray(value)) throw new VendraApiError('invalid-response');
  return /** @type {unknown[]} */ (value);
}

/** @param {unknown} value */
export function string(value) {
  if (typeof value !== 'string') throw new VendraApiError('invalid-response');
  return value;
}

/** @param {unknown} value */
export function integer(value) {
  if (typeof value !== 'number' || !Number.isSafeInteger(value)) {
    throw new VendraApiError('invalid-response');
  }
  return value;
}

/** @param {unknown} value */
export function boolean(value) {
  if (typeof value !== 'boolean') throw new VendraApiError('invalid-response');
  return value;
}

/** @param {unknown} value */
export function translations(value) {
  const entries = Array.isArray(value) && value.length === 0 ? [] : Object.entries(record(value));
  return Object.fromEntries(entries.map(([language, text]) => [language, string(text)]));
}

/** @param {unknown} value */
export function collection(value) {
  const data = record(value);
  const members = list(data.member ?? data['hydra:member']);
  const total = integer(data.totalItems ?? data['hydra:totalItems']);
  return {members, total};
}
