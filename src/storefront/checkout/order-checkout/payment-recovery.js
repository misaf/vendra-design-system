import {vfCustomerId} from '../../customer/account-data.js';

// An online payment leaves for the bank's page and comes back to a new page load, so the order it
// pays for waits in this tab's session meanwhile.
const vfPaymentKey = () => 'vf-online-payment:' + vfCustomerId();

// The sample store's simulated bank: a GET form back to this page's path, carrying the return
// link's query as fields (a GET form replaces the action's own query).
export function vfSimulatedBank(href) {
  const url = new URL(href, location.href);
  return {url: url.pathname, method: 'GET', fields: Object.fromEntries(url.searchParams)};
}
function vfPendingPayment(id) {
  try {
    const record = JSON.parse(sessionStorage.getItem(vfPaymentKey()) || 'null');
    return record && record.id === id ? record : null;
  } catch {
    return null;
  }
}
export function vfKeepPayment(record, customerId = record?.customerId || vfCustomerId()) {
  try {
    if (record) sessionStorage.setItem('vf-online-payment:' + customerId, JSON.stringify(record));
    else sessionStorage.removeItem('vf-online-payment:' + customerId);
    return true;
  } catch {
    return false;
  }
}
// Asks whether the bank took the payment for order `number`. A live store asks the API (
// API.md, B30), in whichever tab the bank returns to: a return link's `result` is never trusted. The
// sample store's simulated bank answers with `demoResult`, and only for an order this tab holds;
// otherwise the customer is told not to pay twice.
/** @param {import('../../session/useStorefrontApi.js').VfApi | null} [api] */
export function vfVerifyPayment(number, demoResult, {setPayment, onPaid, signal}, api = null) {
  const record = vfPendingPayment(number);
  if (api?.live) {
    if (!number) {
      setPayment({status: 'pending', record, number});
      return;
    }
    setPayment({status: 'verifying', record, number});
    api.orderPayment(number).then(
      payment => {
        if (signal.aborted) return;
        const status = payment ? payment.status : 'pending';
        if (status === 'paid' && record) onPaid({...record, ref: payment.reference || ''});
        else
          setPayment({
            status,
            record,
            number,
            reference: payment?.reference || undefined,
            amount: payment?.amount ?? undefined
          });
      },
      () => {
        if (!signal.aborted) setPayment({status: 'pending', record, number});
      }
    );
    return;
  }
  if (!record) {
    setPayment({status: 'pending', record: null, number});
    return;
  }
  setPayment({status: 'verifying', record, number});
  const timer = setTimeout(() => {
    if (demoResult === 'paid') onPaid(record);
    else setPayment({status: demoResult, record, number});
  }, 900);
  signal.addEventListener('abort', () => clearTimeout(timer), {once: true});
}

// Retrying an existing live order requests a new bank redirect for that order.
/** @param {import('../../session/useStorefrontApi.js').VfApi} api */
export function vfRetryLivePayment(currentPayment, {leavePaymentUrl, setPayment, signal}, api) {
  const number = currentPayment.record?.id || currentPayment.number;
  const payment = {...currentPayment, status: 'verifying'};
  setPayment(payment);
  leavePaymentUrl();
  api.payAgain(number).then(
    redirect => {
      if (signal.aborted) return;
      setPayment(
        redirect ? {...payment, status: 'redirecting', redirect} : {...payment, status: 'pending'}
      );
    },
    () => {
      if (!signal.aborted) setPayment({...payment, status: 'pending'});
    }
  );
}
