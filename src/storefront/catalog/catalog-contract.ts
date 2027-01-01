import type {Photo} from '../../design-system/components/Picture/Picture.tsx';
import type {Stock} from '../../design-system/utils/stock.js';

export type CatalogSort = 'featured' | 'newest' | 'low' | 'high';
export type CatalogQuery = {
  view: 'shop' | 'search';
  category?: string;
  page: number;
  stock: boolean;
  sort: CatalogSort;
  search: string;
  filters: string[];
  occasion: string;
  date: string;
  min?: number;
  max?: number;
  preview?: 'loading' | 'error';
};
export interface CatalogProduct {
  id: string;
  laravelId?: number;
  name: string;
  nameKind?: 'title' | 'identifier';
  images: Photo[];
  price: string;
  stock?: Stock;
  sub?: string;
  badge?: string;
  tracking?: {id: string; cat: string; price: number | null};
}
export type CatalogCategory = {slug?: string; label: string; active: boolean; count?: number};
export type CatalogOption = {value: string; label: string; disabled?: boolean};
export type CatalogPriceRange = {max: number; step: number} & (
  | {currency: string; minorUnitsPerMajor: number}
  | {currency?: never; minorUnitsPerMajor?: never}
);
export type CatalogCapabilities = {
  stock: boolean;
  categoryChange: 'refine' | 'navigate';
  defaultOrder: 'featured' | 'position';
  sorts: CatalogSort[];
  quickFilters: {id: string; priceLimit?: number}[];
  price?: CatalogPriceRange;
  priceBounds: 'optional' | 'fixed';
  occasions?: CatalogOption[];
  dates?: CatalogOption[];
  searchTerms: 'merchandising' | 'name-code';
  saved: 'local' | 'customer' | 'unsupported';
};
export type CatalogModel = {
  query: CatalogQuery;
  heading?: string;
  capabilities: CatalogCapabilities;
  state: 'ready' | 'empty' | 'loading' | 'failed' | 'missing';
  categories: CatalogCategory[];
  products: CatalogProduct[];
  paging: {
    kind: 'cumulative' | 'window' | 'none';
    page: number;
    size: number;
    total: number;
    shown: number;
  };
};
export interface CatalogProvider<Result = CatalogModel> {
  read(query: CatalogQuery): Result;
}
