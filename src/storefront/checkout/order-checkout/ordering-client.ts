import {requestCustomerOrdering} from '../../../platform/browser/integrations/customer-ordering.ts';
import type {Bag} from '../../cart/laravel/live-bag.ts';

export function orderingRequest(action: 'review' | 'place', body: object, key?: string) {
  return requestCustomerOrdering(action, {method: 'POST', body, key});
}

export type Review = Pick<Bag, 'lines' | 'linesAmount' | 'currencyCode'> & {
  review: string;
  key: string;
  totalAmount: number;
  deliveryAmount: number;
  paymentName: Record<string, string>;
};

export type Receipt = {
  id: number;
  number: string;
  currencyCode: string;
  totalAmount: number;
};

export function isReceipt(value: Receipt | undefined): value is Receipt {
  return (
    !!value &&
    Number.isSafeInteger(value.id) &&
    value.id > 0 &&
    typeof value.number === 'string' &&
    value.number.trim() !== '' &&
    /^[A-Z]{3}$/.test(value.currencyCode) &&
    Number.isSafeInteger(value.totalAmount) &&
    value.totalAmount >= 0
  );
}
