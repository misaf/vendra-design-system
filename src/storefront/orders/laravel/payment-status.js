// Order.paymentStatus under PaymentStatus's states. `awaiting` and `unconfirmed` (money taken but
// not verified with the bank yet) are both `pending`: the customer is told not to pay again.
const VF_PAYMENT_STATUS = {
  awaiting: 'pending',
  unconfirmed: 'pending',
  paid: 'paid',
  cancelled: 'cancelled',
  failed: 'failed'
};

// An order's online payment as the backend reports it: {status, reference (the bank's tracking code),
// amount (paid)}. Missing payment state is unavailable and checkout keeps recovery open.
const decodePaymentStatus = order => {
  if (!Object.hasOwn(VF_PAYMENT_STATUS, order.paymentStatus)) return null;
  return {
    status: VF_PAYMENT_STATUS[order.paymentStatus],
    reference:
      typeof order.paymentTrackingCode === 'string' && order.paymentTrackingCode
        ? order.paymentTrackingCode
        : null,
    amount: Number.isFinite(order.paidAmount) ? order.paidAmount : null
  };
};

/**
 * Load the matching order's payment status after the customer returns from the gateway.
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/request.js').createRequest>} request
 * @param {string} number
 */
export async function loadOrderPayment(request, number) {
  const response = await request('GET', '/api/sales/orders?number=' + encodeURIComponent(number));
  const orders =
    response?.['hydra:member'] ??
    response?.member ??
    response?.data ??
    (response?.number === number ? [response] : null);
  if (!Array.isArray(orders)) return null;
  const matches = orders.filter(item => item && item.number === number);
  return matches.length === 1 ? decodePaymentStatus(matches[0]) : null;
}
