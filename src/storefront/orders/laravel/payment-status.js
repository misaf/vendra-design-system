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
// amount (paid)}. An unknown or missing status is `pending`, never `paid`.
const decodePaymentStatus = order => ({
  status: (order && VF_PAYMENT_STATUS[order.paymentStatus]) || 'pending',
  reference:
    order && typeof order.paymentTrackingCode === 'string' && order.paymentTrackingCode
      ? order.paymentTrackingCode
      : null,
  amount: order && Number.isFinite(order.paidAmount) ? order.paidAmount : null
});

/**
 * Load the matching order's payment status after the customer returns from the gateway.
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/request.js').createRequest>} request
 * @param {string} number
 */
export async function loadOrderPayment(request, number) {
  const response = await request('GET', '/api/sales/orders?number=' + encodeURIComponent(number));
  const orders =
    (response && (response['hydra:member'] || response.member || response.data)) ||
    (response && response.number ? [response] : []);
  const order = orders.find(item => item && item.number === number);
  return order ? decodePaymentStatus(order) : null;
}
