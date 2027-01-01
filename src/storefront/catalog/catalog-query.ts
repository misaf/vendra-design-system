import type {CatalogQuery, CatalogSort} from './catalog-contract.ts';

import {livePriceBounds} from './price-bounds.js';

/** Normalize the existing route fields without changing the address format. */
export function catalogQuery(
  view: CatalogQuery['view'],
  route: Record<string, unknown>
): CatalogQuery {
  const sort =
    typeof route.sort === 'string' && ['featured', 'newest', 'low', 'high'].includes(route.sort)
      ? (route.sort as CatalogSort)
      : 'featured';
  const page =
    typeof route.page === 'number' || typeof route.page === 'string' ? Number(route.page) : 1;
  return {
    view,
    category:
      typeof route.cat === 'string' && (route.cat !== 'all' || route.live === true)
        ? route.cat
        : undefined,
    page: Number.isSafeInteger(page) && page > 0 ? page : 1,
    stock: route.stock === true,
    sort,
    search: typeof route.q === 'string' ? route.q : '',
    filters: Array.isArray(route.filters)
      ? route.filters.filter((filter): filter is string => typeof filter === 'string')
      : [],
    occasion: typeof route.occasion === 'string' ? route.occasion : 'all',
    date: typeof route.date === 'string' ? route.date : '',
    min:
      typeof route.min === 'number' && Number.isFinite(route.min)
        ? Math.max(0, route.min)
        : undefined,
    max:
      typeof route.max === 'number' && Number.isFinite(route.max)
        ? Math.max(0, route.max)
        : undefined,
    ...(route.live === true && livePriceBounds(route.min, route.max)),
    preview: route.demo === 'loading' || route.demo === 'error' ? route.demo : undefined
  };
}
