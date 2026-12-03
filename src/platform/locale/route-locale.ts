import {notFound} from 'next/navigation';
import {VF_STORE} from '@storefront/src/storefront/store/store-config.js';

export const locales = VF_STORE.languages;

export function requireLocale(value: string, settings: {languages: string[]} = VF_STORE) {
  const locale = settings.languages.find(code => code === value);
  if (!locale) notFound();
  return locale;
}
