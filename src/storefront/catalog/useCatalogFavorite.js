import {useSavedItems} from '../customer/useSavedItems.js';
import {useLiveWishlist, wishlistControl} from '../customer/saved/live-wishlist-context.ts';

/** @param {import('./catalog-contract.ts').CatalogCapabilities['saved']} capability */
export function useCatalogFavorite(capability, store) {
  const local = useSavedItems(
    capability === 'local' ? store : undefined,
    capability === 'local' ? ['VF-8RD5WN'] : []
  );
  const wishlist = useLiveWishlist();
  return product => {
    if (capability === 'local')
      return {fav: local.ids.includes(product.id), toggleFav: () => local.toggle(product.id)};
    if (capability === 'customer') return wishlistControl(wishlist, product.laravelId) ?? {};
    return {};
  };
}
