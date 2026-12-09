// @ts-check

import {laravelDeadline} from '../laravel-http.ts';
import {isRecord} from './errors.mjs';

/** @typedef {import('../laravel-http.ts').LaravelHttp} LaravelHttp */

/**
 * @param {LaravelHttp} http
 * @param {string} path
 * @param {Record<string, string>} [query]
 */
export async function readLaravelCollection(http, path, query = {}) {
  const url = http.url(path);
  url.search = new URLSearchParams(query).toString();
  const deadline = laravelDeadline();
  const seen = new Set();
  /** @type {unknown[]} */
  const records = [];
  /** @type {URL | null} */
  let page = url;
  while (page) {
    if (
      page.origin !== url.origin ||
      page.pathname !== url.pathname ||
      seen.has(page.href) ||
      seen.size >= 50
    )
      throw new Error('Invalid Laravel pagination');
    seen.add(page.href);
    const data = await http.request(page, {signal: deadline});
    const members = isRecord(data) ? (data.member ?? data['hydra:member']) : null;
    if (!Array.isArray(members)) throw new Error('Invalid Laravel collection');
    records.push(...members);
    const view = isRecord(data) ? (data.view ?? data['hydra:view']) : null;
    const next = isRecord(view) ? (view.next ?? view['hydra:next']) : null;
    if (next != null && (typeof next !== 'string' || !next))
      throw new Error('Invalid Laravel page link');
    page = typeof next === 'string' ? new URL(next, page) : null;
  }
  return records;
}
