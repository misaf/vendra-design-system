import type {ProductDetailsData, ProductModel} from './product-contract.ts';
import type {StorefrontApiProduct} from '../product-api';

type Composition =
  | {kind: 'public'; model: ProductModel}
  | {kind: 'sample'; product: StorefrontApiProduct; details: Omit<ProductDetailsData, 'price'>}
  | {kind: 'missing'};

/** A live route cannot recover an absent product from the sample provider. */
export function productComposition(
  model: ProductModel | undefined,
  product: StorefrontApiProduct | undefined,
  details: Omit<ProductDetailsData, 'price'> | undefined,
  live: boolean | undefined
): Composition {
  if (model) return {kind: 'public', model};
  if (live || !product || !details) return {kind: 'missing'};
  return {kind: 'sample', product, details};
}
