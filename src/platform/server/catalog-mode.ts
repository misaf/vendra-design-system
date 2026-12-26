import 'server-only';
import {vfFeatures} from '../../storefront/store/store-config.js';
import {createStorefrontLaravelHttp} from './laravel-http';
import {loadDeploymentMode} from './configuration/store-configuration';

export async function storefrontApiBase() {
  const mode = await loadDeploymentMode();
  return mode.kind === 'laravel' ? mode.apiBase : '';
}

export function liveWishlistEnabled() {
  return process.env.VF_WISHLIST_ENABLED === '1';
}

export function liveOrderingEnabled() {
  return process.env.VF_ORDERING_ENABLED === '1';
}

export function liveOrderHistoryEnabled() {
  return process.env.VF_ORDER_HISTORY_ENABLED === '1';
}

export function liveJournalEnabled() {
  return process.env.VF_JOURNAL_ENABLED === '1' && vfFeatures().journal;
}

export function liveNewsletterHttp(apiBase: string, lang?: string) {
  if (!apiBase || process.env.VF_NEWSLETTER_ENABLED !== '1' || !vfFeatures().newsletter)
    return null;
  try {
    return createStorefrontLaravelHttp({apiBase, lang});
  } catch {
    return null;
  }
}
