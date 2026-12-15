import {createIdempotencyKey} from '../../../platform/browser/integrations/idempotency.js';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {
  vfLineAvailable,
  vfLineItems,
  vfLineQuantityValid,
  vfRepriceLines
} from '../../cart/cart-lines.js';
import {vfAccountLocale, vfCustomerId} from '../../customer/account-data.js';
import {vfDeliveryDate} from '../../delivery/delivery-schedule.js';
import {vfDeliveryChanged} from '../../delivery/delivery-validation.js';
import {snapshotDemoOrderLine} from '../../orders/order-line-view.js';
import {vfPurchasedHistoryLine} from '../../orders/order-records.js';
import {vfCheckoutRequest} from '../checkout-request.js';
import {vfKeepPayment} from './payment-recovery.js';
import {checkoutAttempt} from './checkout-attempt.js';
import {
  findCheckoutAttempt,
  keepCheckoutAttempt,
  clearCheckoutAttempt
} from './checkout-attempt-storage.js';
import {checkoutSubmissionFailure} from './submission-state.js';

export function checkoutOrderReady({store, go}, items, delivery, event = undefined) {
  const changed = vfDeliveryChanged(delivery, new Date(), items);
  const stockChanged = items.some(
    line => !vfLineAvailable(line) || !vfLineQuantityValid(line, items)
  );
  // A price changed since the bag was checked: the bag shows the new price beside its line.
  // Prices already updated but not yet seen in the bag (a reload or a direct visit) count too.
  const priceChanged =
    vfRepriceLines(items).changes.length > 0 ||
    Object.keys(store?.cart?.priceChanges || {}).length > 0;
  if (!changed && !stockChanged && !priceChanged) return true;
  event?.preventDefault();
  if (priceChanged) store?.cart?.reprice();
  go?.({view: 'bag', step: stockChanged || priceChanged ? 'bag' : 'delivery'});
  return false;
}

// An order's analytics parameters (amounts in Toman; the tracker reports them in an ISO currency).
export const orderParams = record => ({
  transaction_id: record.id,
  value: record.totals.total,
  payment_type: record.method,
  items: vfLineItems(record.lines)
});

/** @param {import('../../session/useStorefrontApi.js').VfApi | null} api */
export async function submitOrder(
  props,
  {
    items,
    delivery,
    totals,
    method,
    usable,
    receiptChanged,
    receipt,
    done,
    failed,
    submissionLock,
    updateSubmission,
    paymentStatus,
    lang,
    paymentInProgress,
    setPayment,
    completeOrder
  },
  api,
  track
) {
  const {store} = props;
  if (submissionLock.current || failed || done || paymentInProgress || store?.checkoutPending)
    return;

  const live = !!api?.live;
  const customerId = store?.customerId || vfCustomerId();
  const attemptScope = {tenant: props.tenant || 'default', backend: api?.base || '', customerId};
  const previousAttempt = live ? findCheckoutAttempt(attemptScope) : null;
  if (previousAttempt) {
    // The original request may have succeeded. Only retry it in the same live customer scope.
    if (!live || previousAttempt.record.customerId !== customerId) return;
  } else {
    if (!checkoutOrderReady(props, items, delivery) || !usable || !method) return;
    if (receiptChanged) {
      VF_NAV.focusById('vf-receipt-changed');
      return;
    }
    if (method === 'card' && receipt.last4.length !== 4) {
      updateSubmission({err: true});
      VF_NAV.focusById('vf-last4');
      return;
    }
  }

  // The session lock also protects against duplicate clicks across checkout remounts.
  if (live && store?.beginCheckout && !store.beginCheckout()) return;
  submissionLock.current = true;
  updateSubmission({busy: true});
  try {
    const attempt =
      previousAttempt ||
      createAttempt({
        items,
        delivery,
        totals,
        method,
        paymentStatus,
        lang,
        customerId,
        checkoutSnapshot: store?.checkoutSnapshot,
        last4: receipt.last4,
        ref: receipt.ref,
        live
      });
    const {record, request} = attempt;
    if (live && !keepCheckoutAttempt(attemptScope, attempt)) {
      updateSubmission({paymentSaveError: true});
      return;
    }

    track?.event('add_payment_info', {payment_type: record.method});
    // Save online recovery before the request or redirect can leave the page.
    if (record.method === 'online' && !vfKeepPayment(record)) {
      if (!previousAttempt && live) clearCheckoutAttempt(attemptScope, attempt.key);
      updateSubmission({paymentSaveError: true});
      return;
    }
    updateSubmission({paymentSaveError: false});

    let result = null;
    if (live) {
      try {
        result = await api.checkout(request, attempt.key);
      } catch (error) {
        const failure = checkoutSubmissionFailure(error, attempt, previousAttempt);
        if (!failure.unconfirmedAttempt) clearCheckoutAttempt(attemptScope, attempt.key);
        updateSubmission(failure);
        VF_NAV.focusById('vf-checkout-submit-error');
        return;
      }
    }

    if (live) clearCheckoutAttempt(attemptScope, attempt.key);
    updateSubmission({unconfirmedAttempt: null});
    const placed = live
      ? {
          ...record,
          id: result?.number || record.id,
          lines: result?.lines?.map(line => vfPurchasedHistoryLine(line)) ?? record.lines,
          // Use the entire total from the API so discounts are only counted once.
          totals: result?.totals || record.totals
        }
      : record;
    if (record.method !== 'online') {
      completeOrder(placed);
      return;
    }

    // Checkout placed the order. The bank return will confirm whether it was paid.
    track?.event('order_placed', {...orderParams(placed), payment_status: 'pending'});
    if (live) vfKeepPayment(placed);
    const redirect = result?.redirect || null;
    setPayment(
      live && !redirect
        ? {status: 'pending', record: placed, number: placed.id}
        : {status: 'redirecting', record: placed, redirect}
    );
  } finally {
    if (live) store?.endCheckout?.();
    submissionLock.current = false;
    updateSubmission({busy: false});
  }
}

function createAttempt({
  items,
  delivery,
  totals,
  method,
  paymentStatus,
  lang,
  customerId,
  checkoutSnapshot,
  last4,
  ref,
  live
}) {
  const now = new Date();
  const record = {
    customerId,
    checkoutSnapshot,
    method,
    paymentStatus,
    preferredLocale: vfAccountLocale() || lang,
    id: 'VN-' + now.getTime(),
    status: 'received',
    createdAt: now.toISOString(),
    lines: items.map(snapshotDemoOrderLine),
    delivery: {...delivery, date: delivery.date || vfDeliveryDate(delivery, now, items)},
    totals: {...totals},
    last4,
    ref
  };
  if (!live) return {record, request: null, key: null};
  return checkoutAttempt(
    record,
    vfCheckoutRequest(items, record.delivery, {method, last4, ref}),
    createIdempotencyKey()
  );
}
