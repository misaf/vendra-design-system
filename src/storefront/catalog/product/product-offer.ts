import type {ProductOffer} from './product-contract.ts';
import type {CatalogPrice, LiveCatalogProduct} from '../product.ts';
import type {Stock} from '../../../design-system/utils/stock.d.ts';
import {stockStatus} from '../product-api.js';

export function productOffer(
  product: LiveCatalogProduct,
  unitPrice: CatalogPrice | null
): ProductOffer {
  const quantity =
    typeof product.quantity === 'number' &&
    Number.isSafeInteger(product.quantity) &&
    product.quantity >= 0
      ? product.quantity
      : null;
  return {
    unitPrice,
    inventory: typeof product.inStock === 'boolean' ? {inStock: product.inStock, quantity} : null,
    choices: 'single'
  };
}

/** Validate optional stock metadata before displaying it. The stock flag remains authoritative. */
export function productStock(product: LiveCatalogProduct): Stock | undefined {
  if (typeof product.inStock !== 'boolean') return undefined;
  if (product.inStock && product.quantity === 0) return {status: 'out'};
  const quantity = productOffer(product, null).inventory?.quantity;
  const threshold =
    typeof product.stockThreshold === 'number' &&
    Number.isSafeInteger(product.stockThreshold) &&
    product.stockThreshold >= 0 &&
    quantity != null &&
    quantity > 0
      ? product.stockThreshold
      : null;
  const rawDate =
    typeof product.availabilityDate === 'string' ? product.availabilityDate.slice(0, 10) : '';
  const date =
    /^\d{4}-\d{2}-\d{2}$/.test(rawDate) &&
    Number.isFinite(Date.parse(rawDate)) &&
    new Date(rawDate).toISOString().slice(0, 10) === rawDate
      ? rawDate
      : null;
  return stockStatus({
    id: product.id ?? 0,
    inStock: product.inStock,
    quantity,
    stockThreshold: threshold,
    availableSoon: product.availableSoon === true,
    availabilityDate: date
  });
}

export function purchasableQuantity(offer: ProductOffer): number {
  if (!offer.inventory?.inStock || !offer.unitPrice) return 0;
  // Older product records may omit quantity. A single item can still be checked by the server.
  return Math.min(99, offer.inventory.quantity ?? 1);
}
