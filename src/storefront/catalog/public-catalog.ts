import type {
  CatalogCategory,
  CatalogModel,
  CatalogProduct,
  CatalogPriceRange,
  CatalogQuery
} from './catalog-contract.ts';

export function publicCatalogModel(
  query: CatalogQuery,
  data: {
    categories: CatalogCategory[];
    products: CatalogProduct[];
    total: number;
    page: number;
    priceRange?: CatalogPriceRange;
  } | null,
  settings: {size: number; all: string; saved: boolean; heading?: string},
  missing = false
): CatalogModel {
  const categories = data?.categories ?? [];
  const products = data?.products ?? [];
  return {
    heading: settings.heading,
    query: {
      ...query,
      filters: [],
      occasion: 'all',
      date: '',
      preview: undefined
    },
    capabilities: {
      stock: true,
      categoryChange: 'navigate',
      defaultOrder: 'position',
      sorts: ['featured', 'newest', 'low', 'high'],
      price: data?.priceRange,
      priceBounds: 'optional',
      quickFilters: [{id: 'stock'}],
      searchTerms: 'name-code',
      saved: settings.saved ? 'customer' : 'unsupported'
    },
    state: missing ? 'missing' : !data ? 'failed' : products.length ? 'ready' : 'empty',
    categories: [{label: settings.all, active: !query.category}, ...categories],
    products,
    paging: {
      kind: 'window',
      page: data?.page ?? query.page,
      size: settings.size,
      total: data?.total ?? 0,
      shown: products.length
    }
  };
}
