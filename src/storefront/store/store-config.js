// Store identity and contact details. Change these once, then run npm run generate.
// Localized fields use {en, fa}; phone numbers and URLs remain left-to-right.
import {localeConfig} from '../../design-system/utils/locales.js';
import {storeFeatures} from './store-features.js';
import {
  localize,
  localLocaleSettings,
  storefrontLocale,
  storefrontLocales
} from './locale-settings.js';
import {vfOnServer} from '../../platform/browser/environment.js';
import {vfRuntime} from '../../platform/browser/runtime.js';

export const VF_STORE = {
  tenant: 'default', // This store's theme: a slug from tokens/tenants/ (e.g. 'clay') or 'default'.
  // The storefront's enabled languages in switch order. With one, the language switch is hidden and
  // links in the other language open in this one.
  ...localLocaleSettings,
  // Optional parts of the storefront: each id turns one on; leave one out to turn it off (its page,
  // links and fields go with it). The ids: STORE_FEATURES in store-features.js.
  // Add-ons and the handwritten card's message follow VF_ADDONS in catalog.js.
  /** @type {import('./store-features.js').StoreFeature[]} */
  features: ['promoCodes', 'sameDay', 'weddings', 'journal', 'reminders', 'newsletter'],
  currency: 'IRT', // The active currency: a key in `currencies`.
  // Units per 1 Toman (prices are stored in Toman). Toman and Rial are fixed; the others are SAMPLE
  // rates. A real store takes them from its own rate source and keeps them current.
  currencies: {
    IRT: {rate: 1, decimals: 0, symbol: '', en: 'Toman', fa: 'تومان', ar: 'تومان'},
    IRR: {rate: 10, decimals: 0, symbol: '', en: 'Rial', fa: 'ریال', ar: 'ريال'},
    USD: {rate: 1 / 100000, decimals: 2, symbol: '$', en: 'USD', fa: 'دلار'},
    EUR: {rate: 1 / 110000, decimals: 2, symbol: '€', en: 'EUR', fa: 'یورو'},
    AED: {rate: 1 / 27000, decimals: 0, symbol: '', en: 'AED', fa: 'درهم'}
  },
  // Products per "Show more" page in the shop (the API's itemsPerPage). Keep it a multiple of 12 so
  // every page fills whole rows of the 2-, 3- and 4-column grids. The six sample products fit on one
  // page; the paging tests serve this module with a smaller size (e2e/catalog/shop-paging.spec.mjs).
  shopPageSize: 12,
  // Journal posts per page: the featured story and three more (the API's itemsPerPage). The sample
  // uses 4 so paging shows with seven posts; a real store usually shows 7–13.
  journalPageSize: 4,
  // The studio's ready-made designs, already arranged and quickest to send: the home page shows them
  // first, in this order, by product code (docs/API.md B32). Sold-out
  // ones are skipped.
  featuredProducts: ['VF-4CJ6ZB', 'VF-8RD5WN', 'VF-3HX9TP', 'VF-9FA2KE'],
  // How many of the latest journal posts the home page shows.
  homePosts: 3,
  apiBase: '', // Empty keeps every integration in local demo mode.
  // Where analytics events go, after the visitor accepts them (docs/API.md B31); null sends nothing.
  analyticsUrl: null,
  occasionDates: {mothers: []}, // Published ISO dates; otherwise dates helpers estimate.
  // The simulated bank's answer to an online payment: paid, cancelled, failed or pending (VF_PAYMENT_RESULTS).
  // Demo mode only: with an apiBase the API answers (docs/API.md B30).
  paymentDemo: {online: 'paid'},
  // The payment gateway the backend sends online payments to, named for the customer, e.g.
  // {en: 'Zarinpal', fa: 'زرین‌پال'}. null: none is connected yet, so a live store (apiBase set)
  // hides online payment, since it would only reach the simulated bank (docs/API.md B30).
  /** @type {{en: string, fa: string} | null} */
  gateway: null,
  // Site-wide message above the header; null hides it. {delivery} becomes when an order placed now
  // arrives (with a link to the same-day designs while that's today); {freeDelivery} the free-delivery
  // threshold. `mobile` is an optional shorter version for phones, where the bar has less room.
  announcement: {
    en: '{delivery} Free delivery over {freeDelivery}.',
    fa: '{delivery} ارسال رایگان برای سفارش‌های بالای {freeDelivery}.',
    ar: '{delivery} التوصيل مجاني للطلبات فوق {freeDelivery}.',
    mobile: {en: '{delivery}', fa: '{delivery}', ar: '{delivery}'}
  },
  brand: {en: 'Vendra Florist', fa: 'گل‌فروشی وندرا', ar: 'زهور فندرا'},
  // Optional asset overrides for this deployment; see guidelines/tenant-onboarding.md.
  /** @type {import('./brand.js').BrandAssets} */
  brandAssets: {},
  // One or two sentences under the brand in the footer.
  tagline: {
    en: 'Hand-tied flowers from our Karaj studio, delivered across Karaj and Tehran.',
    fa: 'گل‌های دست‌بسته از استودیوی ما در کرج، با ارسال در کرج و تهران.'
  },
  // The studio's full street address, and a short line on finding the door (a landmark, the
  // entrance or parking; null hides it). SAMPLE values: a real store writes its own.
  address: {
    en: '24 Golestan Blvd, Azimiyeh, Karaj, Alborz',
    fa: 'البرز، کرج، عظیمیه، بلوار گلستان، پلاک ۲۴'
  },
  findUs: {
    en: 'Ground-floor shop beside the pharmacy. Free parking in the side street.',
    fa: 'مغازهٔ همکف، کنار داروخانه. پارک رایگان در کوچهٔ کناری.'
  },
  studio: {lat: 35.8352, lng: 50.975}, // The shop's front door, shown on the contact map and used for directions.
  // The store's IANA time zone: opening hours, delivery dates and same-day cut-offs follow its clock,
  // wherever the customer is.
  timeZone: 'Asia/Tehran',
  // Opening hours on the store's clock (OpeningHours in opening-hours.d.ts). `week` lists runs of weekdays
  // (0 Sunday … 6 Saturday) with "HH:MM" times; a closing time at or before the opening time runs
  // past midnight. `exceptions` replace one date's hours (holidays): `closed: true` or their own
  // opens/closes, with an optional label. The Nowruz dates are SAMPLES.
  hours: {
    week: [{days: [0, 1, 2, 3, 4, 5, 6], opens: '08:00', closes: '22:00'}],
    exceptions: [
      {date: '2027-03-21', closed: true, label: {en: 'Nowruz', fa: 'نوروز'}},
      {date: '2027-03-22', opens: '12:00', closes: '20:00', label: {en: 'Nowruz', fa: 'نوروز'}}
    ]
  },
  phone: '+989129333034',
  phoneLabel: '+98 912 933 3034',
  // Contact channels: null hides one (the phone is required). Without WhatsApp, its links, the tab
  // bar's chat button and the WhatsApp payment method go too.
  whatsapp: 'https://wa.me/989129333034',
  instagram: {url: 'https://instagram.com/misaf1990', label: '@misaf1990'},
  email: '', // Optional public email, shown in the footer; '' hides it.
  // Trust seals from the eNamad and Samandehi panels: paste each seal's link and image URL as the
  // panel gives them (`image: null` shows the seal's name instead). The sample store has none
  // issued, so it links to the issuers' own sites; [] hides the seals.
  trustSeals: [
    {kind: 'enamad', href: 'https://enamad.ir/', image: null},
    {kind: 'samandehi', href: 'https://samandehi.ir/', image: null}
  ],
  // Who built the storefront, credited in the footer's bottom line; null hides it.
  credit: {name: 'Misaf', url: 'https://github.com/misaf'},
  // Delivery pin map. OpenStreetMap's tile server is for light use: a busy store should switch
  // `tiles` to a commercial or self-hosted tile service. center is [latitude, longitude].
  map: {
    tiles: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    attribution: '© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
    center: [35.8327, 50.9654],
    zoom: 13
  },
  // Account balance. Signed-in customers top up, then pay for orders from their balance. Paying from a
  // balance of at least `discountFrom` takes `discountPercent` off the products (not delivery). Amounts are in Toman.
  wallet: {
    discountFrom: 100_000_000,
    discountPercent: 5,
    topUps: [10_000_000, 50_000_000, 100_000_000],
    minTopUp: 1_000_000,
    maxTopUp: 500_000_000
  },
  // How this store takes payment: each entry turns one method on, and the checkout lists them in this
  // order and starts on the first one the order can use (the balance, when it covers the order). Leave one out to turn it off (the account's Balance tab goes with `wallet`). Methods and
  // their settings: PAYMENT_METHODS in checkout/payment-options.js.
  /** @type {import('../checkout/payment-options.js').PaymentMethod[]} */
  paymentMethods: [
    {id: 'wallet'},
    {
      id: 'card',
      cardNumber: '6221061072645437',
      holder: {en: 'Vendra Florist', fa: 'گل‌فروشی وندرا'},
      bank: {en: 'Saman Bank', fa: 'بانک سامان'}
    },
    {id: 'online'},
    // Pay on delivery reaches these delivery zones only.
    {id: 'cod', zones: ['central', 'outer']},
    {id: 'whatsapp'}
  ]
};

// Each optional part of the storefront as on or off (vfFeatures().promoCodes…), read from
// VF_STORE.features each time.
export function vfFeatures() {
  return storeFeatures(VF_STORE.features);
}
// Every language the storefront has copy for, by code: its tag, direction, digits, calendar and
// switch label (the package's LOCALES). A new language adds its entry here, its code to
// VF_STORE.languages and its copy beside every page's English (tests/storefront.test.mjs checks).
export const VF_LOCALES = storefrontLocales;
/**
 * @param {string} lang
 * @param {import('./locale-settings.js').StorefrontLocaleSettings} [settings]
 */
export function vfLocale(lang, settings) {
  return (settings || VF_STORE).languages.includes(lang)
    ? storefrontLocale(lang) || storefrontLocales.en
    : localeConfig(lang, storefrontLocales, vfDefaultLanguage(settings));
}
/** @template T
 * @param {Record<string, T> | undefined | null} table
 * @param {string} lang
 * @param {import('./locale-settings.js').StorefrontLocaleSettings} [settings]
 * @returns {T}
 */
export function vfLocalize(table, lang, settings) {
  return localize(table, lang, vfDefaultLanguage(settings));
}
/**
 * @param {string} lang
 * @param {import('./locale-settings.js').StorefrontLocaleSettings} [settings]
 */
export function vfCopyLanguage(lang, settings) {
  return /** @type {'en' | 'fa'} */ (vfLocalize({en: 'en', fa: 'fa'}, lang, settings));
}
export function vfPlural(count, forms, lang = 'en') {
  const rule = new Intl.PluralRules(vfLocale(lang).tag).select(Number(count));
  return forms[rule] ?? forms.other;
}
// An enabled default takes precedence over the language switch order.
/** @param {import('./locale-settings.js').StorefrontLocaleSettings} [settings] */
export function vfDefaultLanguage(settings = VF_STORE) {
  const {defaultLanguage, languages} = settings;
  return languages.includes(defaultLanguage) ? defaultLanguage : languages[0];
}
// `lang` when the storefront offers it, otherwise its default language.
/** @param {string} lang
 * @param {import('./locale-settings.js').StorefrontLocaleSettings} [settings]
 */
export function vfLanguage(lang, settings = VF_STORE) {
  return settings.languages.includes(lang) ? lang : vfDefaultLanguage(settings);
}
// Whether orders go to the store's API (VF_STORE.apiBase or vfRuntime.api.setBase), not the local demo.
// The build's prerender has no API client: there the configured apiBase decides, as on first load.
export function vfLiveStore() {
  if (vfOnServer()) return !!VF_STORE.apiBase;
  return !!vfRuntime.api?.live;
}
// The payment methods the store offers, in its order; WhatsApp orders need the store's WhatsApp, and
// a live store takes online payments only through a connected gateway (VF_STORE.gateway).
export function vfPaymentMethods() {
  return VF_STORE.paymentMethods.filter(
    method =>
      (method.id !== 'whatsapp' || !!VF_STORE.whatsapp) &&
      (method.id !== 'online' || !!VF_STORE.gateway || !vfLiveStore())
  );
}
