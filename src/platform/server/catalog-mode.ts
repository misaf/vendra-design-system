import 'server-only';
import {connection} from 'next/server';
import {VF_STORE, vfFeatures} from '../../storefront/store/store-config.js';
import {createStorefrontLaravelHttp} from './laravel-http';

export async function storefrontApiBase() {
  if (process.env.NEXT_PUBLIC_VF_NEXT_EXPORT === 'true') return '';
  // Read the deployment's configuration at request time, including when the image was built
  // without a backend. Static exports always stay in demo mode.
  await connection();
  return (process.env.VF_API_BASE?.trim() || VF_STORE.apiBase).trim();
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
