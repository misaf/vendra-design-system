// Vendra browser API client. An empty base enables demo mode.
import {subscribeToNewsletter} from '../../../storefront/catalog/laravel/newsletter.js';
import {loadCatalogStock} from '../../../storefront/catalog/laravel/stock.js';
import {createLiveCheckoutMethods} from '../../../storefront/checkout/laravel/checkout.js';
import {submitInquiry} from '../../../storefront/content/laravel/inquiries.js';
import {vfAccountLocale} from '../../../storefront/customer/account-data.js';
import {createSavedItems} from '../../../storefront/customer/laravel/saved-items.js';
import {vfDefaultLanguage, VF_STORE} from '../../../storefront/store/store-config.js';
import {createRequest} from './request.js';
import {createIdempotentSubmission} from './idempotency.js';

/** @typedef {import('../../../storefront/customer/laravel/saved-items.js').SavedRequestScope} SavedRequestScope */

/**
 * @typedef {object} VfApi The Vendra API client (src/platform/browser/integrations/api.js).
 * @property {string} base
 * @property {boolean} live
 * @property {(base: string) => void} setBase
 * @property {{read: number, write: number}} timeouts
 * @property {(order: any, idempotencyKey?: string) => Promise<any>} checkout
 * @property {(number: string) => Promise<any>} orderPayment
 * @property {(number: string) => Promise<any>} payAgain
 * @property {(payload: any) => Promise<any>} inquiry
 * @property {(email: string, name?: string) => Promise<any>} newsletter
 * @property {() => Promise<any>} loadStock
 * @property {(scope?: SavedRequestScope) => Promise<string[] | null>} loadSaved
 * @property {(id: string, scope?: SavedRequestScope) => Promise<any>} saveItem
 * @property {(id: string, scope?: SavedRequestScope) => Promise<any>} unsaveItem
 * @property {() => string} preferredLocale
 */

async function acknowledgeDemoSubmission() {
  await new Promise(resolve => setTimeout(resolve, 600));
  return null;
}

/** @returns {VfApi} */
export function vfCreateApi() {
  const client = {
    base: VF_STORE.apiBase || '',
    setBase(base) {
      client.base = (base || '').replace(/\/$/, '');
    },
    get live() {
      return !!client.base;
    },
    // Order and inquiry submissions may need longer than reads.
    timeouts: {read: 10000, write: 20000}
  };
  const request = createRequest(client);
  const {idempotencyKey, submit} = createIdempotentSubmission(request);
  const liveCheckout = createLiveCheckoutMethods(request, submit);

  return Object.assign(client, {
    idempotencyKey,
    ...createSavedItems(() => (client.live ? request : null)),
    loadStock: () => (client.live ? loadCatalogStock(request) : Promise.resolve(null)),
    checkout: (body, key) =>
      client.live ? liveCheckout.checkout(body, key) : Promise.resolve(null),
    orderPayment: number =>
      client.live ? liveCheckout.orderPayment(number) : Promise.resolve(null),
    payAgain: number => (client.live ? liveCheckout.payAgain(number) : Promise.resolve(null)),
    inquiry: body => (client.live ? submitInquiry(submit, body) : acknowledgeDemoSubmission()),
    newsletter: (email, name) =>
      client.live ? subscribeToNewsletter(request, email, name) : acknowledgeDemoSubmission(),
    // Communications use the saved preference or the active storefront language.
    preferredLocale: () =>
      vfAccountLocale() || document.documentElement.getAttribute('lang') || vfDefaultLanguage()
  });
}
