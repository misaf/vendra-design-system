import type {CatalogPrice} from '../catalog/product.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import {vfLocale, vfLocalize} from '../store/store-config.js';

/** Catalog prices use major units, while confirmed bag amounts use minor units. */
export function formatCatalogMoney(
  {amount, currency}: CatalogPrice,
  lang: string,
  settings?: StorefrontLocaleSettings
) {
  const {tag, digits} = vfLocale(lang, settings);
  if (currency === 'IRT') {
    return (
      new Intl.NumberFormat(tag, {numberingSystem: digits}).format(amount) +
      ' ' +
      vfLocalize({en: 'Toman', fa: 'تومان', ar: 'تومان'}, lang, settings)
    );
  }
  return new Intl.NumberFormat(tag, {
    style: 'currency',
    currency,
    numberingSystem: digits,
    maximumFractionDigits: currency === 'IRR' ? 2 : undefined
  }).format(amount);
}
