import {requestCustomerOrdering} from '../../../platform/browser/integrations/customer-ordering.ts';

export type {Bag, BagLine} from '../bag-contract.ts';

type BagChange = {
  customerId: number;
  productId: number;
  quantity: number;
  add?: true;
};

export function readLiveBag(signal?: AbortSignal) {
  return requestCustomerOrdering('bag', {signal});
}

export function writeLiveBag(change: BagChange) {
  return requestCustomerOrdering('bag', {method: 'PUT', body: change});
}
