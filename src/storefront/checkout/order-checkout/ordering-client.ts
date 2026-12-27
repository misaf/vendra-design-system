import {requestCustomerOrdering} from '../../../platform/browser/integrations/customer-ordering.ts';

import type {DeliveryReviewRequest} from './ordering-contract.ts';

type CustomerRequest = {customerId: number};

export function orderingRequest(
  action: 'review',
  body: DeliveryReviewRequest & CustomerRequest
): Promise<Response>;
export function orderingRequest(
  action: 'place',
  body: {review: string} & CustomerRequest,
  key: string
): Promise<Response>;
export function orderingRequest(action: 'review' | 'place', body: object, key?: string) {
  return requestCustomerOrdering(action, {method: 'POST', body, key});
}

export {decodeReview, isReceipt} from './ordering-contract.ts';
export type {Review, Receipt} from './ordering-contract.ts';
