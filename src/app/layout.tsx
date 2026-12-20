import {browserCustomerSession} from '../platform/server/browser-customer-session';
import {loadLocaleSettings} from '../platform/locale/server-settings';
import type {ReactNode} from 'react';
import {StorefrontDocument} from './_document/StorefrontDocument';
import {
  liveJournalEnabled,
  liveNewsletterHttp,
  liveOrderingEnabled,
  liveWishlistEnabled,
  storefrontApiBase
} from '../platform/server/catalog-mode';
import {VF_STORE} from '@storefront/src/storefront/store/store-config.js';
import {storefrontProfile} from '../platform/server/storefront-profile';
import './_styles/tailwind.css';
import '@storefront/src/design-system/storefront.css';
import './_styles/custom.css';
import '@storefront/src/app/globals.css';

export default async function Layout({children}: {children: ReactNode}) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const apiBase = await storefrontApiBase();
  const live = Boolean(apiBase);
  return (
    <StorefrontDocument
      localeSettings={settings}
      tenant={VF_STORE.tenant}
      live={live}
      profile={live ? storefrontProfile() : undefined}
      liveJournal={liveJournalEnabled()}
      liveCustomerAccount={Boolean(apiBase && browserCustomerSession())}
      liveOrdering={Boolean(apiBase && browserCustomerSession() && liveOrderingEnabled())}
      liveWishlist={Boolean(apiBase && browserCustomerSession() && liveWishlistEnabled())}
      liveNewsletter={Boolean(liveNewsletterHttp(apiBase))}
    >
      {children}
    </StorefrontDocument>
  );
}
