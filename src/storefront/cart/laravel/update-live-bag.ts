import {orderingRequest, type Bag} from '../../checkout/order-checkout/ordering-client.ts';

type BagUpdate = {kind: 'updated'; bag: Bag} | {kind: 'guest'} | {kind: 'failed'; code: string};

export async function updateLiveBag(
  customerId: number,
  productId: number,
  quantity: number
): Promise<BagUpdate> {
  try {
    const response = await orderingRequest('bag', 'PUT', {customerId, productId, quantity});
    if (response.status === 401) return {kind: 'guest'};
    if (response.status === 422) {
      const {code} = await response.json();
      return {kind: 'failed', code: code === 'bag' ? 'bagChanged' : (code ?? 'failed')};
    }
    if (response.ok) {
      const bag: Bag = await response.json();
      if (bag.customerId === customerId) return {kind: 'updated', bag};
    }
  } catch {
    return {kind: 'failed', code: 'failed'};
  }
  return {kind: 'failed', code: 'failed'};
}
