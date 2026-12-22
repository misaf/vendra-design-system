import {requestCustomerOrdering} from '../../../platform/browser/integrations/customer-ordering.ts';

export type BagLine = {
  productId: number;
  quantity: number;
  name: Record<string, string>;
  unitAmount: number | null;
};

export type Bag = {
  customerId: number;
  expiresAt: string;
  lines: BagLine[];
  currencyCode: string;
  linesAmount: number;
  bankTransfer: boolean;
};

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
