import {decodeBag, type Bag} from '../../cart/bag-contract.ts';

export type DeliveryReviewRequest = {
  recipientName: string;
  latitude: number;
  longitude: number;
  paymentReference: string | null;
};

// Shared submission controls consume the provider's action and pending state.
export type CheckoutPlaceAction = {
  label: string;
  loading?: boolean;
  disabled?: boolean;
  onClick: () => void;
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
    typeof value.currencyCode === 'string' &&
    /^[A-Z]{3}$/.test(value.currencyCode) &&
    Number.isSafeInteger(value.totalAmount) &&
    value.totalAmount >= 0
  );
}

export function decodeReview(value: unknown, customerId: number): Review | null {
  if (!value || typeof value !== 'object') return null;
  const result = value as Record<string, unknown>;
  const bag = decodeBag({...result, bankTransfer: true});
  if (
    !bag ||
    bag.customerId !== customerId ||
    !bag.lines.length ||
    bag.lines.some(line => line.unitAmount === null) ||
    typeof result.review !== 'string' ||
    !result.review.trim() ||
    typeof result.key !== 'string' ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/.test(result.key) ||
    typeof result.deliveryAmount !== 'number' ||
    !Number.isSafeInteger(result.deliveryAmount) ||
    result.deliveryAmount < 0 ||
    typeof result.totalAmount !== 'number' ||
    !Number.isSafeInteger(result.totalAmount) ||
    result.totalAmount !== bag.linesAmount + result.deliveryAmount ||
    !result.paymentName ||
    typeof result.paymentName !== 'object' ||
    (Array.isArray(result.paymentName) && result.paymentName.length !== 0) ||
    Object.values(result.paymentName).some(name => typeof name !== 'string')
  )
    return null;
  return {
    review: result.review,
    key: result.key,
    lines: bag.lines,
    linesAmount: bag.linesAmount,
    currencyCode: bag.currencyCode,
    deliveryAmount: result.deliveryAmount,
    totalAmount: result.totalAmount,
    paymentName: result.paymentName as Record<string, string>
  };
}
