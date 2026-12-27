import {useEffect, useRef} from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import type {Wishlist} from './live-wishlist-context.ts';
import {publicSavedModel} from './public-saved-model.ts';

/** Focus follows a removal only once the same customer's server-confirmed list has changed. */
export function usePublicSavedModel(
  wishlist: Wishlist | null,
  link: (id: string) => {href: string},
  unavailable: string,
  customerId?: number,
  visible = true
) {
  const removal = useRef<{customerId: number; id: number; index: number} | null>(null);
  useEffect(() => {
    const request = removal.current;
    if (!request) return;
    const state = wishlist?.state;
    if (!visible || state?.kind !== 'ready' || state.customerId !== request.customerId) {
      removal.current = null;
      return;
    }
    if (wishlist?.pending) return;
    removal.current = null;
    if (!state.items.some(item => item.sellableId === request.id))
      VF_NAV.focusAfterRemoval('.ag-product__fav', request.index);
  }, [wishlist, visible]);
  const model = publicSavedModel(wishlist, link, unavailable, customerId);
  const state = wishlist?.state;
  if (model.state !== 'ready' || state?.kind !== 'ready') return model;
  return {
    ...model,
    items: model.items.map((item, index) => ({
      ...item,
      remove: () => {
        if (typeof item.id !== 'number' || model.pending) return;
        removal.current = {customerId: state.customerId, id: item.id, index};
        item.remove();
      }
    }))
  };
}
