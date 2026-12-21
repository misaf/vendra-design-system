import {vfLocale, vfLocalize} from '../store/store-config.js';

/**
 * @param {number} amount
 * @param {string} currency
 * @param {string} lang
 * @param {import('../store/locale-settings.js').StorefrontLocaleSettings} [settings]
 */
export function formatLaravelOrderMoney(amount, currency, lang, settings) {
  const {tag, digits} = vfLocale(lang, settings);
  if (currency === 'IRT') {
    const value = new Intl.NumberFormat(tag, {numberingSystem: digits}).format(amount);
    return value + ' ' + vfLocalize({en: 'Toman', fa: 'تومان', ar: 'تومان'}, lang, settings);
  }
  const format = new Intl.NumberFormat(tag, {
    style: 'currency',
    currency,
    numberingSystem: digits,
    // Laravel encodes IRR with two minor-unit digits. Intl defaults to whole rials.
    maximumFractionDigits: currency === 'IRR' ? 2 : undefined
  });
  return format.format(amount / 10 ** format.resolvedOptions().maximumFractionDigits);
}
