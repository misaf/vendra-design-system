export const WISHLISTS = '/api/customers/wishlists';
export const SAVED_ITEMS = '/api/customers/saved-items';

/** @param {unknown} wishlist @returns {Array<{id: number, sellableId: number, sellableType: 'product', metadata?: unknown}>} */
export function productItems(wishlist) {
  if (
    !wishlist ||
    typeof wishlist !== 'object' ||
    !('items' in wishlist) ||
    !Array.isArray(wishlist.items)
  )
    throw new Error('Invalid Laravel wishlist');
  return wishlist.items.filter(
    item =>
      item?.sellableType === 'product' &&
      Number.isSafeInteger(item.sellableId) &&
      item.sellableId > 0 &&
      Number.isSafeInteger(item.id) &&
      item.id > 0
  );
}
