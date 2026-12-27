import type {Bag, BagLine} from '../../cart/laravel/live-bag.ts';
import {readLiveBag, writeLiveBag} from '../../cart/laravel/live-bag.ts';

export type PurchaseOutcome =
  | {kind: 'confirmed'; bag: Bag; line: BagLine & {unitAmount: number}; existing: boolean}
  | {kind: 'guest' | 'invalid' | 'failed'};

import {decodeBag, positive} from '../../cart/bag-contract.ts';
export {decodeBag as decodePurchaseBag} from '../../cart/bag-contract.ts';

export async function addPublicProduct(
  productId: number,
  quantity: number,
  reads = readLiveBag,
  writes = writeLiveBag
): Promise<PurchaseOutcome> {
  if (!positive(productId) || !positive(quantity) || quantity > 99) return {kind: 'invalid'};
  try {
    const session = await reads();
    if (session.status === 401) return {kind: 'guest'};
    if (!session.ok) return {kind: 'failed'};
    const before = decodeBag(await session.json());
    if (!before) return {kind: 'failed'};
    const existing = before.lines.find(line => line.productId === productId);
    if (existing)
      return existing.unitAmount === null
        ? {kind: 'invalid'}
        : {
            kind: 'confirmed',
            bag: before,
            line: {...existing, unitAmount: existing.unitAmount},
            existing: true
          };
    const response = await writes({customerId: before.customerId, productId, quantity, add: true});
    if (response.status === 401) return {kind: 'guest'};
    if (response.status === 422) return {kind: 'invalid'};
    if (!response.ok) return {kind: 'failed'};
    const bag = decodeBag(await response.json());
    if (!bag || bag.customerId !== before.customerId) return {kind: 'failed'};
    const line = bag.lines.find(item => item.productId === productId);
    if (!line || line.unitAmount === null) return {kind: 'invalid'};
    return {
      kind: 'confirmed',
      bag,
      line: {...line, unitAmount: line.unitAmount},
      existing: line.quantity !== quantity
    };
  } catch {
    return {kind: 'failed'};
  }
}
