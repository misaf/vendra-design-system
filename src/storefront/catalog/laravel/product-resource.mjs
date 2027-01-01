// @ts-check

import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {
  boolean,
  integer,
  record,
  string,
  translations
} from '../../../platform/server/laravel/response-fields.mjs';
import {currentProductPrice} from './price.js';

/**
 * @param {unknown} value
 * @param {unknown} [resolvedPrice]
 * @returns {import('../product.js').CatalogProduct}
 */
export function productFromApi(value, resolvedPrice) {
  const data = record(value);
  /** @satisfies {import('../../../platform/server/laravel/openapi.generated').ProductResource} */
  const product = {
    id: integer(data.id),
    token: string(data.token),
    name: translations(data.name),
    slug: translations(data.slug),
    inStock: boolean(data.inStock)
  };
  if (!product.token) throw new VendraApiError('invalid-response');
  return {
    id: product.id,
    code: product.token,
    name: product.name,
    slug: product.slug,
    inStock: product.inStock,
    price: currentProductPrice(resolvedPrice ?? data.effectiveProductPrice)
  };
}
