import {vfCustomerId} from '../../customer/account-data.js';
import {vfCheckoutResultFromApi, vfGatewayRedirect} from './checkout-response.js';
import {loadOrderPayment} from '../../orders/laravel/payment-status.js';

/**
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/request.js').createRequest>} request
 * @param {ReturnType<typeof import('../../../platform/browser/integrations/idempotency.js').createIdempotentSubmission>['submit']} submit
 */
export function createLiveCheckoutMethods(request, submit) {
  // POST /api/sales/checkout {cartToken, currencyCode, gateway, paymentReference, …} (vfCheckoutRequest)
  // -> the created order with accepted lines, totals and optional redirect (API.md B3, B30).
  // Retries reuse the same Idempotency-Key for the same customer and order content.
  const checkout = async (body, idempotencyKey) => {
    if (idempotencyKey)
      return vfCheckoutResultFromApi(
        await request('POST', '/api/sales/checkout', body, {idempotencyKey})
      );
    return submit(
      'checkout:' + vfCustomerId(),
      '/api/sales/checkout',
      body,
      vfCheckoutResultFromApi
    );
  };
  const orderPayment = async number => {
    if (!number) return null;
    return loadOrderPayment(request, number);
  };
  // POST /api/sales/payments {orderNumber} -> a new attempt for the same order after a failed or
  // cancelled payment: where to send the browser (API.md B30, "Pay again"). Never a second order.
  const payAgain = async number => {
    if (!number) return null;
    const r = await request('POST', '/api/sales/payments', {orderNumber: number});
    return vfGatewayRedirect(r && (r.payment || r));
  };
  return {checkout, orderPayment, payAgain};
}
