import type {Photo} from '../../design-system/components/Picture/Picture.d.ts';
import type {ProductCardProps} from '../../design-system/components/ProductCard/ProductCard.d.ts';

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
  nameKind?: ProductCardProps['nameKind'];
  images: Photo[];
  price: string;
  stock?: ProductCardProps['stock'];
  sub?: string;
  badge?: string;
  tracking?: {id: string; cat: string; price: number | null};
}
export type CatalogCategory = {slug?: string; label: string; active: boolean; count?: number};
export type CatalogOption = {value: string; label: string; disabled?: boolean};
export type CatalogCapabilities = {
  stock: boolean;
  categoryChange: 'refine' | 'navigate';
  defaultOrder: 'featured' | 'position';
  sorts: CatalogSort[];
  quickFilters: {id: string; priceLimit?: number}[];
  price?: {max: number; step: number};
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
