import {createContext, useContext} from 'react';
import type {SavedCatalogProducts} from '../../catalog/laravel/storefront-catalog';

export type SavedItem = {id: number; sellableId: number};
type Ready = {
  kind: 'ready';
  customerId: number;
  expiresAt: string;
  items: SavedItem[];
  products?: SavedCatalogProducts;
};
export type WishlistState = Ready | {kind: 'loading' | 'guest' | 'failed'};
type Wishlist = {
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
