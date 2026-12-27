import type {Wishlist} from './live-wishlist-context.ts';
import type {SavedPageModel} from '../customer-contract.ts';

export function publicSavedModel(
  wishlist: Wishlist | null,
  link: (id: string) => {href: string},
  unavailable: string,
  customerId?: number
): SavedPageModel {
  if (!wishlist) return {state: 'unsupported', items: [], pending: false};
  const {state, pending, refresh, toggle} = wishlist;
  if (state.kind !== 'ready') return {state: state.kind, items: [], pending, retry: refresh};
  if (customerId !== undefined && state.customerId !== customerId)
    return {state: 'loading', items: [], pending, retry: refresh};
  return {
    state: 'ready',
    pending,
    retry: refresh,
    items: state.items.map(({sellableId}) => {
      const product = state.products?.[sellableId];
      return product
        ? {...product, ...link(product.id), id: sellableId, remove: () => toggle(sellableId)}
        : {
            id: sellableId,
            name: unavailable,
            nameKind: 'title',
            images: [],
            remove: () => toggle(sellableId)
          };
    })
  };
}
