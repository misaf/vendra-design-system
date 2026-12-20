import {checkoutAttempt} from './checkout-attempt.js';

function scopeKey({tenant, backend, customerId}) {
  return (
    'vf-checkout-attempt:' + JSON.stringify([tenant, backend]) + ':' + JSON.stringify(customerId)
  );
}

export function findCheckoutAttempt(scope) {
  try {
    const data = JSON.parse(sessionStorage.getItem(scopeKey(scope)) || 'null');
    if (
      data &&
      typeof data.key === 'string' &&
      data.key &&
      data.record?.customerId === scope.customerId &&
      data.request &&
      typeof data.request === 'object' &&
      !Array.isArray(data.request)
    ) {
      return checkoutAttempt(data.record, data.request, data.key);
    }
  } catch {}
  return null;
}

export function keepCheckoutAttempt(scope, attempt) {
  try {
    sessionStorage.setItem(scopeKey(scope), JSON.stringify(attempt));
    return true;
  } catch {
    return false;
  }
}

export function keepCheckoutReceipt(scope, key, receipt) {
  const attempt = findCheckoutAttempt(scope);
  if (attempt?.key !== key) return false;
  return keepCheckoutAttempt(
    scope,
    checkoutAttempt({...attempt.record, receipt}, attempt.request, key)
  );
}

export function clearCheckoutAttempt(scope, key) {
  try {
    if (findCheckoutAttempt(scope)?.key === key) sessionStorage.removeItem(scopeKey(scope));
  } catch {}
}
