// Browser analytics and payment helpers are installed by the Next.js client entry.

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
 * @property {VfTracker | null} track Analytics; null until installed (and on the server).
 * @property {any} payment Card helpers (src/storefront/checkout/payments.js: bankOf, luhn, setPayCard); null
 *   until installed (and on the server).
 */

/** @type {VfRuntime} */
export const vfRuntime = {
  track: null,
  payment: null
};
