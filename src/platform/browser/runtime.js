// The storefront's runtime: the browser integrations and page-wide state every page, the shell and
// the shared logic use, in one object that modules import instead of reading window globals.
// The Next.js client entry installs the API client, analytics, asset base and tenant loader before
// the first render. During static export the integrations stay null.

/** @typedef {import('../../storefront/customer/laravel/saved-items.js').SavedRequestScope} SavedRequestScope */

/**
 * @typedef {object} VfApi The Vendra API client (src/platform/browser/integrations/api.js).
 * @property {string} base
 * @property {boolean} live
 * @property {(base: string) => void} setBase
 * @property {{read: number, write: number}} timeouts
 * @property {(order: any) => Promise<any>} checkout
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

/**
 * @typedef {object} VfTracker Analytics (src/platform/browser/integrations/analytics.js).
 * @property {(name: string, params?: object) => void} event
 * @property {(product: any, qty?: number, unit?: number) => object | null} item
 * @property {Record<string, any>} EVENTS
 * @property {object[]} log The last 50 events, for QA.
 * @property {() => string} consent The visitor's choice: 'all', 'essential' or '' (not chosen yet).
 * @property {(value: string) => void} setConsent
 * @property {(listener: (event: object) => void) => () => void} subscribe
 * @property {() => Record<string, string>} attribution Where the visit came from (utm_* values and
 *   the referrer's host).
 */

/**
 * @typedef {object} VfRuntime
 * @property {VfApi | null} api The API client; null until installed (and on the server).
 * @property {VfTracker | null} track Analytics; null until installed (and on the server).
 * @property {any} payment Card helpers (src/storefront/checkout/payments.js: bankOf, luhn, setPayCard); null
 *   until installed (and on the server).
 * @property {string} assetBase Where product images, map scripts and tenant themes are served
 *   from (the build's base path); '' until components/storefront/tenant-theme.js sets it.
 * @property {(tenant: string) => void} useTenant Loads a tenant's theme stylesheet; a no-op until
 *   components/storefront/tenant-theme.js installs the loader.
 * @property {boolean} offlineDisplay Whether this build ships the offline display worker and manifest.
 * @property {string} tenant The tenant whose theme this document shows ('' before the first).
 * @property {boolean} viewed Whether this document has shown a page yet (SPA page views).
 * @property {(() => void) | null} restoreSession Restore browser state after the first page hydrates.
 * @property {'' | 'hydrated'} rendered Whether the Next.js page has hydrated, for browser tests.
 */

/** @type {VfRuntime} */
export const vfRuntime = {
  api: null,
  track: null,
  payment: null,
  assetBase: '',
  useTenant: () => {},
  offlineDisplay: false,
  tenant: '',
  viewed: false,
  restoreSession: null,
  rendered: ''
};
