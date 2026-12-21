import {vfAssetBase} from '../../../platform/browser/environment.js';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  clearCheckoutAttempt,
  findCheckoutAttempt,
  keepCheckoutAttempt,
  keepCheckoutReceipt
} from './checkout-attempt-storage.js';
import {isReceipt, orderingRequest, type Receipt, type Review} from './ordering-client.ts';

type Scope = {tenant: string; backend: string; customerId: number};
type Attempt = Readonly<{key: string; request: Readonly<{review: string}>}>;
type Confirmation = {key: string; order: Receipt};

export function liveCheckoutScope(tenant: string, customerId: number): Scope {
  return {tenant, backend: vfAssetBase() + 'ordering', customerId};
}

export function restoreOrder(scope: Scope) {
  const saved = findCheckoutAttempt(scope);
  if (!saved) return null;
  if (isReceipt(saved.record.receipt)) {
    return {
      kind: 'confirmed',
      confirmation: {key: saved.key, order: saved.record.receipt}
    } as const;
  }
  return {kind: 'pending', attempt: saved as Attempt} as const;
}

export function acknowledgeOrder(scope: Scope, key: string) {
  clearCheckoutAttempt(scope, key);
}

export function prepareOrder(scope: Scope, review: Pick<Review, 'review' | 'key'>): Attempt | null {
  const attempt = checkoutAttempt(
    {customerId: scope.customerId},
    {review: review.review},
    review.key
  );
  return keepCheckoutAttempt(scope, attempt) ? attempt : null;
}

type Placement =
  | {kind: 'confirmed'; confirmation: Confirmation}
  | {kind: 'refused'; code: 'bag' | 'delivery' | 'gateway' | 'review'}
  | {kind: 'guest' | 'conflict' | 'pending'};

export async function placeOrder(scope: Scope, attempt: Attempt): Promise<Placement> {
  const {key, request} = attempt;
  try {
    const response = await orderingRequest(
      'place',
      'POST',
      {...request, customerId: scope.customerId},
      key
    );
    if (response.status === 401) return {kind: 'guest'};
    if (response.status === 409) return {kind: 'conflict'};
    if (response.status === 422) {
      const {code} = await response.json();
      // Laravel has checked for a committed replay before returning these refusals.
      if (code === 'bag' || code === 'delivery' || code === 'gateway' || code === 'review') {
        clearCheckoutAttempt(scope, key);
        return {kind: 'refused', code};
      }
    }
    if (response.status === 201) {
      const {customerId, order} = await response.json();
      if (customerId === scope.customerId && isReceipt(order)) {
        // The checkout can unmount while placement is in flight.
        keepCheckoutReceipt(scope, key, order);
        return {kind: 'confirmed', confirmation: {key, order}};
      }
    }
  } catch {
    // The request may have committed even if the response could not be read.
  }
  return {kind: 'pending'};
}
