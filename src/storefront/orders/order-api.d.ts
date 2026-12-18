import type {ApiRecord} from '../catalog/product-api.js';

/** API order status → storefront step. */
export declare const ORDER_STATUS: Record<string, string>;

export declare function orderFromApi(
  order: ApiRecord,
  options: {
    line(line: ApiRecord): Record<string, unknown>;
    delivery: Record<string, unknown>;
    method: string;
    preferredLocale: 'en' | 'fa';
  }
): Record<string, unknown>;
