// Normalize events to the design-system contract, add language and currency, and keep the last
// 50 events for QA. Subscribers receive events only after the visitor accepts analytics. Page
// views and purchases include campaign attribution. The shell reports VendraProvider events here.
import {analytics} from '../../../design-system/utils/analytics.js';
import {VF_STORE} from '../../../storefront/store/store-config.js';
import {VF_CATEGORY_ITEM} from '../../../storefront/catalog/categories.js';
/**
 * @typedef {object} VfTracker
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

const CONSENT_KEY = 'vf-consent';

export function vfReadAnalyticsConsent() {
  try {
    const value = localStorage.getItem(CONSENT_KEY);
    return ['all', 'essential'].includes(value) ? value : '';
  } catch {
    return '';
  }
}

// The browser entry creates one tracker per document for attribution, consent and batching.
/** @returns {VfTracker} */
export function vfCreateTracker() {
  const EVENTS = analytics.EVENTS;
  // Where this visit came from, read once from the landing address. A landing with utm_* values
  // replaces what the tab holds; otherwise the tab's first landing stands, so coming back from the
  // bank or a payment page doesn't count as a new source. The tab keeps it in sessionStorage only
  // while the visitor accepts analytics; until then it stays in memory, and no event leaves anyway.
  const CAMPAIGN_KEY = 'vf-attribution';
  const keepCampaign = value => {
    try {
      if (value) sessionStorage.setItem(CAMPAIGN_KEY, JSON.stringify(value));
      else sessionStorage.removeItem(CAMPAIGN_KEY);
    } catch {}
  };
  const storedCampaign = () => {
    try {
      const value = JSON.parse(sessionStorage.getItem(CAMPAIGN_KEY) || 'null');
      if (!value || typeof value !== 'object' || Array.isArray(value)) return null;
      return Object.fromEntries(
        Object.entries(value).filter(
          ([key, text]) => analytics.ATTRIBUTION_KEYS.includes(key) && typeof text === 'string'
        )
      );
    } catch {
      return null;
    }
  };
  let landing = {};
  try {
    landing = analytics.attribution({
      search: location.search,
      referrer: document.referrer,
      host: location.hostname
    });
  } catch {}
  const tagged = Object.keys(landing).some(key => key !== 'referrer_host');
  const campaign = (!tagged && vfReadAnalyticsConsent() === 'all' && storedCampaign()) || landing;
  keepCampaign(vfReadAnalyticsConsent() === 'all' ? campaign : null);
  const attribution = () => ({...campaign});
  const setConsent = value => {
    try {
      localStorage.setItem(CONSENT_KEY, value);
    } catch {}
    keepCampaign(value === 'all' ? campaign : null);
  };
  const log = [];
  const listeners = [];
  const subscribe = listener => {
    listeners.push(listener);
    return () => listeners.splice(listeners.indexOf(listener), 1);
  };
  const context = () => ({language: document.documentElement?.lang || 'en'});
  const item = (p, qty = 1, unit) =>
    p
      ? {
          item_id: p.id,
          item_name:
            p.cat && VF_CATEGORY_ITEM.en[p.cat] ? VF_CATEGORY_ITEM.en[p.cat] + ' ' + p.id : p.id,
          item_category: p.cat,
          price: unit ?? p.price,
          quantity: qty
        }
      : null;
  const event = (name, params = {}) => {
    const dropped = [];
    // The visit's source goes only with the events that take it (page_view, purchase).
    const source = Object.fromEntries(
      Object.entries(campaign).filter(([key]) => EVENTS[name]?.params.includes(key))
    );
    const money = {currency: VF_STORE.currency, currencies: VF_STORE.currencies};
    const built = analytics.event(
      name,
      analytics.inCurrency(name, {...context(), ...source, ...params}, money),
      dropped
    );
    if (!built) {
      console.warn('VF_TRACK: unknown event', name);
      return;
    }
    // A parameter outside the contract never leaves; say so while building the page.
    if (dropped.length) console.warn('VF_TRACK: ' + name + ' left out', dropped.join(', '));
    log.push(built);
    if (log.length > 50) log.shift();
    if (vfReadAnalyticsConsent() !== 'all') return;
    listeners.forEach(listener => listener(built));
  };
  // The store's own collector (VF_STORE.analyticsUrl, docs/API.md B31): events go in batches of
  // up to 20, and whatever is waiting goes when the page is hidden, by sendBeacon so leaving the page
  // doesn't lose it. Only events that passed consent reach the queue.
  if (VF_STORE.analyticsUrl) {
    const queue = [];
    const flush = () => {
      if (!queue.length) return;
      const batch = JSON.stringify({events: queue.splice(0)});
      const body = new Blob([batch], {type: 'application/json'});
      if (!navigator.sendBeacon || !navigator.sendBeacon(VF_STORE.analyticsUrl, body))
        fetch(VF_STORE.analyticsUrl, {method: 'POST', body, keepalive: true}).catch(() => {});
    };
    subscribe(built => {
      queue.push({...built, at: new Date().toISOString()});
      if (queue.length >= 20) flush();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden') flush();
    });
  }
  return {
    event,
    item,
    EVENTS,
    log,
    consent: vfReadAnalyticsConsent,
    setConsent,
    attribution,
    subscribe
  };
}
