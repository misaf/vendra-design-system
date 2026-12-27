import {createContext, useContext} from 'react';
import type {WishlistState} from '../customer-contract.ts';
export type {SavedItem, WishlistState} from '../customer-contract.ts';
export type Wishlist = {
  state: WishlistState;
  pending: boolean;
  writeFailed: boolean;
  refresh: () => void;
  toggle: (productId: number) => void;
};
export const WishlistContext = createContext<Wishlist | null>(null);

export function useLiveWishlist() {
  return useContext(WishlistContext);
}

export function wishlistControl(wishlist: Wishlist | null, productId: number | undefined) {
  if (wishlist?.state.kind !== 'ready' || !productId) return undefined;
  return {
    favoriteDisabled: wishlist.pending,
    fav: wishlist.state.items.some(item => item.sellableId === productId),
    toggleFav: () => wishlist.toggle(productId)
  };
}
