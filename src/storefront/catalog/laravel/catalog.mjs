// @ts-check

import {laravelDeadline} from '../../../platform/server/laravel-http.ts';
import {
  readLaravelCollection,
  readLaravelPages
} from '../../../platform/server/laravel/collection.mjs';
import {isRecord, VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {currentProductPrice, productPriceReferenceId} from './price.js';
export {currentProductPrice};

/** @typedef {import('../../../platform/server/laravel-http.ts').LaravelHttp} LaravelHttp */

/** @param {LaravelHttp} catalog @param {number} id @param {AbortSignal} signal */
async function readPrice(catalog, id, signal) {
  // The reference supplies only the ID; the storefront config supplies the backend.
  const price = await catalog
    .request('/api/catalog/product-prices/' + id, {signal})
    .catch(error => {
      if (error instanceof VendraApiError && error.kind === 'not-found') return null;
      throw error;
    });
  return isRecord(price) && price.id === id ? price : null;
}

/**
 * @param {unknown} record
 * @returns {record is {id: number, slug: Record<string, unknown>, name: Record<string, unknown>, active?: boolean}}
 */
function isCategory(record) {
  return (
    isRecord(record) &&
    Number.isSafeInteger(record.id) &&
    isRecord(record.slug) &&
    isRecord(record.name)
  );
}

/** @param {LaravelHttp} catalog @param {boolean} [includeMultimedia] */
export async function loadLiveCategories(catalog, includeMultimedia = true) {
  const pages = readLaravelPages(
    catalog,
    '/api/catalog/product-categories',
    includeMultimedia ? {include: 'multimedia'} : {},
    {format: 'jsonapi'}
  );
  const categories = [];
  for await (const page of pages) {
    if (!Array.isArray(page.data)) throw new Error('Invalid Laravel collection');
    /** @type {Map<string, unknown>} */
    const included = new Map();
    for (const resource of Array.isArray(page.included) ? page.included : []) {
      if (resource?.type === 'Multimedia' && typeof resource.id === 'string') {
        included.set(resource.id, resource.attributes);
      }
    }

    for (const resource of page.data) {
      const {attributes, relationships} = resource ?? {};
      const {_id, ...fields} = attributes ?? {};
      const category = {...fields, id: _id ?? fields.id};
      if (!isCategory(category)) throw new Error('Invalid florist category');
      if (category.active === false) continue;
      const references = relationships?.multimedia?.data;
      const multimedia = (Array.isArray(references) ? references : [])
        .map(reference => (reference?.type === 'Multimedia' ? included.get(reference.id) : null))
        .filter(isRecord);
      categories.push({...category, multimedia});
    }
  }
  return categories;
}

/** @typedef {import('../product.js').CatalogPrice} ProductPrice */
/** @typedef {import('../product.js').LiveCatalogProduct} CatalogProduct */

/**
 * @param {unknown} record
 * @returns {record is CatalogProduct}
 */
function isProduct(record) {
  return (
    isRecord(record) &&
    typeof record.token === 'string' &&
    !!record.token.trim() &&
    (record.name == null || isRecord(record.name)) &&
    (record.description == null || isRecord(record.description)) &&
    (record.inStock == null || typeof record.inStock === 'boolean')
  );
}

/**
 * @param {LaravelHttp} catalog
 * @param {Record<string, string>} [query]
 * @returns {Promise<CatalogProduct[]>}
 */
async function readProducts(catalog, query) {
  const records = await readLaravelCollection(catalog, '/api/catalog/products', query);
  if (!records.every(isProduct)) throw new Error('Invalid florist product');
  return records;
}

/**
 * @param {LaravelHttp} catalog
 * @param {Record<string, string>} query
 * @param {'/api/catalog/products' | '/api/catalog/featured-products'} [endpoint]
 */
export async function loadLiveProductPage(catalog, query, endpoint = '/api/catalog/products') {
  const url = catalog.url(endpoint);
  url.search = new URLSearchParams({
    ...query,
    include: 'effectiveProductPrice,multimedia'
  }).toString();
  const data = await catalog.request(url, {headers: {Accept: 'application/vnd.api+json'}});
  if (!isRecord(data) || !Array.isArray(data.data) || !isRecord(data.meta))
    throw new Error('Invalid Laravel catalog page');
  const total = data.meta.totalItems;
  if (typeof total !== 'number' || !Number.isSafeInteger(total) || total < data.data.length)
    throw new Error('Invalid Laravel catalog total');

  const included = new Map(
    (Array.isArray(data.included) ? data.included : []).map(resource => [
      resource.type + ':' + resource.id,
      resource.attributes
    ])
  );
  /** @param {unknown} reference */
  function related(reference) {
    return isRecord(reference) ? included.get(reference.type + ':' + reference.id) : null;
  }

  const products = data.data.map(resource => {
    const {attributes, relationships} = resource ?? {};
    const media = relationships?.multimedia?.data;
    const product = {
      ...attributes,
      id: attributes?._id ?? attributes?.id,
      multimedia: Array.isArray(media) ? media.map(related).filter(isRecord) : [],
      effectiveProductPrice: related(relationships?.effectiveProductPrice?.data)
    };
    if (!isProduct(product)) throw new Error('Invalid florist product');
    return product;
  });
  return {products, total};
}

/**
 * @typedef {{kind: 'found', product: CatalogProduct, price: ProductPrice | null}
 * | {kind: 'missing'}
 * | {kind: 'unavailable'}} ProductLookup
 */

/**
 * @param {LaravelHttp} catalog
 * @param {string} token
 * @returns {Promise<ProductLookup>}
 */
export async function lookupLiveProduct(catalog, token) {
  try {
    const records = await readProducts(catalog, {token});
    const match = records.find(record => record.token === token);
    if (!match) return {kind: 'missing'};
    const product = await loadProductPrice(catalog, match);
    return {kind: 'found', product, price: currentProductPrice(product.effectiveProductPrice)};
  } catch {
    return {kind: 'unavailable'};
  }
}

// Saved products and legacy links use the numeric catalog identifier from Laravel.
/** @param {LaravelHttp} catalog @param {number} id */
export async function readLiveProductRecordById(catalog, id) {
  const result = await catalog.request('/api/catalog/products/' + id).catch(error => {
    if (error instanceof VendraApiError && error.kind === 'not-found') return null;
    throw error;
  });
  if (result === null) return null;
  if (!isProduct(result) || result.id !== id) throw new Error('Invalid florist product');
  return result;
}

/** @param {LaravelHttp} catalog @param {number} id */
export async function readLiveProductById(catalog, id) {
  const product = await readLiveProductRecordById(catalog, id);
  return product === null ? null : loadProductPrice(catalog, product);
}

/** @param {LaravelHttp} catalog @param {CatalogProduct} product */
async function loadProductPrice(catalog, product) {
  if (typeof product.effectiveProductPrice !== 'string') return product;
  const reference = productPriceReferenceId(product.effectiveProductPrice);
  return {
    ...product,
    effectiveProductPrice: reference ? await readPrice(catalog, reference, laravelDeadline()) : null
  };
}
