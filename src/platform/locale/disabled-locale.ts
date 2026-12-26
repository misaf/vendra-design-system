import {storefrontLocale} from '../../storefront/store/locale-settings.js';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';

/** Replace a known disabled locale segment without changing the route or query. */
export function disabledLocalePath(pathname: string, settings: StorefrontLocaleSettings) {
  const match = /^\/([^/]+)(\/.*)?$/.exec(pathname);
  if (!match) return null;
  let segment: string;
  try {
    segment = decodeURIComponent(match[1]);
  } catch {
    return null;
  }
  const locale = storefrontLocale(segment);
  if (!locale || settings.languages.includes(segment)) return null;
  return {locale: locale.code, pathname: '/' + settings.defaultLanguage + (match[2] || '/')};
}
