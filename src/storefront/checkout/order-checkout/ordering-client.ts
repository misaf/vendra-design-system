import {vfAssetBase} from '../../../platform/browser/environment.js';

export function orderingRequest(
  action: 'bag' | 'review' | 'place',
  method = 'GET',
  body?: object,
  key?: string,
  signal?: AbortSignal
) {
  return fetch(vfAssetBase() + 'api/customer-ordering/?action=' + action, {
    method,
    headers: {
      ...(body ? {'Content-Type': 'application/json'} : {}),
      ...(key ? {'Idempotency-Key': key} : {})
    },
    body: body ? JSON.stringify(body) : undefined,
    cache: 'no-store',
    redirect: 'error',
    signal
  });
}

export type Line = {
  productId: number;
  quantity: number;
  name: Record<string, string>;
  unitAmount: number | null;
};

export type Bag = {
  customerId: number;
  expiresAt: string;
  lines: Line[];
  currencyCode: string;
  linesAmount: number;
  bankTransfer: boolean;
};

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
