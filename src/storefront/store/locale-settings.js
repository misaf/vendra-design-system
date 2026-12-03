import {LOCALES} from '../../design-system/utils/locales.js';

/** @type {import('../../design-system/utils/locales').Locales} */
export const storefrontLocales = {
  ...LOCALES,
  ar: {
    code: 'ar',
    tag: 'ar-AE',
    label: 'ع',
    switchName: 'ع، العربية',
    dir: 'rtl',
    digits: 'arab',
    calendar: 'gregory',
    font: 'arabic'
  }
};

const tag = value => String(value || '').toLowerCase();
const language = value => tag(value).split('-')[0];
const lookup = (table, value) =>
  Object.entries(table || {}).find(([key]) => tag(key) === tag(value))?.[1];

export function storefrontLocale(value) {
  const exact = lookup(storefrontLocales, value);
  if (exact) return exact;
  const base = lookup(storefrontLocales, language(value));
  if (!base) return undefined;
  try {
    const [canonical] = Intl.getCanonicalLocales(value);
    return {...base, code: canonical, tag: canonical};
  } catch {
    return undefined;
  }
}

/** @typedef {{languages: string[], defaultLanguage: string}} StorefrontLocaleSettings */

/** Validate the same settings shape at the local and tenant-loader boundaries.
 * @param {StorefrontLocaleSettings} settings
 * @returns {StorefrontLocaleSettings}
 */
export function defineLocaleSettings({languages, defaultLanguage}) {
  const enabled = languages.map(code => {
    const locale = storefrontLocale(code);
    if (!locale) throw new RangeError('Unsupported storefront locale: ' + code);
    return locale.code;
  });
  const primary = storefrontLocale(defaultLanguage)?.code;
  if (!enabled.length || new Set(enabled).size !== enabled.length)
    throw new RangeError('Storefront locales must be nonempty and unique');
  if (!primary || !enabled.includes(primary))
    throw new RangeError('The default storefront locale must be enabled');
  return {languages: enabled, defaultLanguage: primary};
}

/** @template T
 * @param {Record<string, T> | undefined | null} table
 * @param {string} locale
 * @param {string} [fallback]
 * @returns {T | undefined}
 */
export function localize(table, locale, fallback = 'en') {
  return (
    lookup(table, locale) ??
    lookup(table, language(locale)) ??
    lookup(table, fallback) ??
    lookup(table, language(fallback)) ??
    lookup(table, 'en')
  );
}

// These public values are shared by the client bundle, the route server, and the static export.
export const localLocaleSettings = defineLocaleSettings({
  languages: process.env.NEXT_PUBLIC_VF_STOREFRONT_LOCALES?.split(',').map(code => code.trim()) || [
    'en',
    'fa'
  ],
  defaultLanguage: process.env.NEXT_PUBLIC_VF_STOREFRONT_DEFAULT_LOCALE || 'en'
});
