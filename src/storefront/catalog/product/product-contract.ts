import type {CatalogProduct} from '../catalog-contract.ts';
import type {CatalogPrice} from '../product.ts';
import type {Photo} from '../../../design-system/components/Picture/Picture.d.ts';

import type {ProductDetailsData} from './components/StorefrontProductHeading/ProductDetails.tsx';
export type {
  ProductDetailsData,
  ProductLocale
} from './components/StorefrontProductHeading/ProductDetails.tsx';

export type ProductOffer = {
  unitPrice: CatalogPrice | null;
  inventory: {inStock: boolean; quantity: number | null} | null;
  choices: 'configured' | 'single';
};

/** Public product reads share the catalog identity and media contract. */
export interface ProductModel {
  product: CatalogProduct;
  details: ProductDetailsData;
  offer: ProductOffer;
  category?: {slug: string; label: string};
}

export type ProductReadResult =
  | {kind: 'found'; model: ProductModel}
  | {kind: 'missing'}
  | {kind: 'unavailable'};

export type PurchaseSummary = {label: string; total: string; hint?: string};
export type PurchaseAction = {
  label: string;
  disabled?: boolean;
  pending?: boolean;
  loadingLabel?: string;
  href?: string;
  onClick?: () => void;
};
export type PurchaseQuantity = {
  value: number;
  max: number;
  disabled?: boolean;
  labels: {value: string; decrease: string; increase: string};
  onChange: (value: number) => void;
};
export type PurchaseSave = {
  label: string;
  active?: boolean;
  disabled?: boolean;
  onClick: () => void;
};
export interface PurchaseControls {
  summary?: PurchaseSummary;
  quantity?: PurchaseQuantity;
  save?: PurchaseSave;
  add?: PurchaseAction;
  notice?: {tone: 'info' | 'danger'; title: string};
}
export interface PurchaseConfirmation {
  title?: string;
  open: boolean;
  onClose: () => void;
  lines: {
    image?: Photo;
    name: string;
    nameKind?: CatalogProduct['nameKind'];
    meta?: string;
    total: string;
  }[];
  sums: {label: string; value: string; strong?: boolean}[];
  onCheckout?: (event: unknown) => void;
}

export interface ProductConfiguration {
  showSizes: boolean;
  sizes: {value: string; label: string; desc?: string}[];
  size: string;
  onSizeChange: (value: string) => void;
  showAddons: boolean;
  addons: {label: string; on: boolean; toggle: () => void}[];
  labels: {size: string; extras: string};
}
export interface ProductCare {
  deliveryText?: string;
  inquiry?: {href: string; label: string};
  items: {id: string; title: string; content: string}[];
}
export interface ProductPresentation {
  model: ProductModel;
  configuration?: ProductConfiguration;
  purchase: PurchaseControls;
  care?: ProductCare;
  confirmation?: PurchaseConfirmation | null;
}
