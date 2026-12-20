// @ts-check

import {createLaravelHttp} from '../../../platform/server/laravel-http.ts';
import {readLaravelPages} from '../../../platform/server/laravel/collection.mjs';
import {VendraApiError} from '../../../platform/server/laravel/errors.mjs';
import {productItems, SAVED_ITEMS, WISHLISTS} from './wishlist-resource.js';

/** @param {number} id */
function wishlistId(id) {
  if (!Number.isSafeInteger(id) || id < 1) throw new TypeError('Invalid wishlist identifier');
  return id;
}

/**
 * Create one requester for the current authenticated tenant. The caller owns session lifecycle.
 * @param {Parameters<typeof createLaravelHttp>[0]} context
 */
export function createCustomerWishlist(context) {
  if (!context.storefrontOrigin || !context.customerAccessToken?.trim())
    throw new VendraApiError('unauthorized');
  const http = createLaravelHttp(context);
  return {
    async listProducts() {
      for await (const page of readLaravelPages(http, WISHLISTS, {})) {
        const wishlists = page.member ?? page['hydra:member'];
        if (!Array.isArray(wishlists)) throw new VendraApiError('invalid-response');
        const selected = wishlists.find(
          entry =>
            entry && typeof entry === 'object' && 'isDefault' in entry && entry.isDefault === true
        );
        if (selected) return productItems(selected);
      }
      return [];
    },

    /** @param {number} productId */
    async saveProduct(productId) {
      const result = await http.request(SAVED_ITEMS, {
        method: 'POST',
        body: JSON.stringify({sellableType: 'product', sellableId: wishlistId(productId)})
      });
      const saved = productItems(result).find(item => item.sellableId === productId);
      if (!saved) throw new VendraApiError('invalid-response');
      return saved;
    },

    /** @param {number} savedItemId */
    async removeProduct(savedItemId) {
      await http.request(SAVED_ITEMS + '/' + wishlistId(savedItemId), {method: 'DELETE'}, 204);
    }
  };
}
