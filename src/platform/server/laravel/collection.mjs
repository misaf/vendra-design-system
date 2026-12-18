// @ts-check

import {laravelDeadline} from '../laravel-http.ts';
import {isRecord} from './errors.mjs';

/** @typedef {import('../laravel-http.ts').LaravelHttp} LaravelHttp */

const jsonApi = 'application/vnd.api+json';

/**
 * @param {LaravelHttp} http
 * @param {string} path
 * @param {Record<string, string>} [query]
 */
export async function readLaravelCollection(http, path, query = {}) {
  /** @type {unknown[]} */
  const records = [];
  for await (const data of readLaravelPages(http, path, query)) {
    const members = data.member ?? data['hydra:member'];
    if (!Array.isArray(members)) throw new Error('Invalid Laravel collection');
    records.push(...members);
  }
  return records;
}

/**
 * @param {LaravelHttp} http
 * @param {string} path
 * @param {Record<string, string>} query
 * @param {{format?: 'jsonapi', preserveQuery?: boolean}} [options]
 */
export async function* readLaravelPages(http, path, query, {format, preserveQuery} = {}) {
  const url = http.url(path);
  url.search = new URLSearchParams(query).toString();
  const deadline = laravelDeadline();
  const seen = new Set();
  /** @type {URL | null} */
  let page = url;
  while (page) {
    if (preserveQuery) {
      for (const [name, value] of Object.entries(query)) page.searchParams.set(name, value);
    } else if (format === 'jsonapi' && query.include) {
      page.searchParams.set('include', query.include);
    }
    if (
      page.origin !== url.origin ||
      page.pathname !== url.pathname ||
      seen.has(page.href) ||
      seen.size >= 50
    )
      throw new Error('Invalid Laravel pagination');
    seen.add(page.href);
    const data = await http.request(page, {
      signal: deadline,
      headers: format === 'jsonapi' ? {Accept: jsonApi} : undefined
    });
    if (!isRecord(data)) throw new Error('Invalid Laravel collection');
    yield data;

    const view = format === 'jsonapi' ? data.links : (data.view ?? data['hydra:view']);
    const next = isRecord(view) ? (view.next ?? view['hydra:next']) : null;
    if (next != null && (typeof next !== 'string' || !next))
      throw new Error('Invalid Laravel page link');
    page = typeof next === 'string' ? new URL(next, page) : null;
  }
}
