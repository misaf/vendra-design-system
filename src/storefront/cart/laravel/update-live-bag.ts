import {decodeBag} from '../bag-contract.ts';
import {writeLiveBag, type Bag} from './live-bag.ts';

type BagUpdate = {kind: 'updated'; bag: Bag} | {kind: 'guest'} | {kind: 'failed'; code: string};

export async function updateLiveBag(
  customerId: number,
  productId: number,
  quantity: number
): Promise<BagUpdate> {
  try {
    const response = await writeLiveBag({customerId, productId, quantity});
    if (response.status === 401) return {kind: 'guest'};
    if (response.status === 422) {
      const {code} = await response.json();
      return {kind: 'failed', code: code === 'bag' ? 'bagChanged' : (code ?? 'failed')};
    }
    if (response.ok) {
      const bag = decodeBag(await response.json());
      const line = bag?.lines.find(item => item.productId === productId);
      if (bag?.customerId === customerId && (quantity === 0 ? !line : line?.quantity === quantity))
        return {kind: 'updated', bag};
    }
  } catch {
    return {kind: 'failed', code: 'failed'};
  }
  return {kind: 'failed', code: 'failed'};
}
