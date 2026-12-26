import {browserCustomerSession} from '../platform/server/browser-customer-session';
import {loadLocaleSettings} from '../platform/locale/server-settings';
import type {ReactNode} from 'react';
import {StorefrontDocument} from './_document/StorefrontDocument';
import {
  liveJournalEnabled,
  liveNewsletterHttp,
  liveOrderingEnabled,
  liveOrderHistoryEnabled,
  liveWishlistEnabled,
  storefrontApiBase
} from '../platform/server/catalog-mode';
import {VF_STORE} from '@storefront/src/storefront/store/store-config.js';
import {loadStoreConfiguration} from '../platform/server/configuration/store-configuration';
import {publicProfile} from '../storefront/store/configuration-validation';
import {sampleShellConfiguration} from '../storefront/shell/sample-shell-configuration';
import {createDemoShellProvider} from '../demo/shell-provider';
import {createLaravelShellProvider} from '../platform/server/shell/laravel-provider';
import './_styles/tailwind.css';
import '@storefront/src/design-system/storefront.css';
import './_styles/custom.css';
import '@storefront/src/app/globals.css';

export default async function Layout({children}: {children: ReactNode}) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const apiBase = await storefrontApiBase();
  const configuration = await loadStoreConfiguration(VF_STORE.tenant);
  const live = Boolean(apiBase);
  const profile = publicProfile(configuration.profile);
  const account = Boolean(apiBase && browserCustomerSession());
  const capabilities = {
    account,
    journal: liveJournalEnabled(),
    ordering: account && liveOrderingEnabled(),
    saved: account && liveWishlistEnabled(),
    newsletter: Boolean(liveNewsletterHttp(apiBase)),
    tracking: account && liveOrderHistoryEnabled()
  };
  const shellProvider = live
    ? createLaravelShellProvider({apiBase, settings, profile, capabilities})
    : createDemoShellProvider(sampleShellConfiguration(settings, VF_STORE.tenant, profile));
  const shell = await shellProvider.read();
  return (
    <StorefrontDocument
      localeSettings={settings}
      tenant={VF_STORE.tenant}
      live={live}
      profile={profile}
      shell={shell}
      liveJournal={liveJournalEnabled()}
      liveCustomerAccount={capabilities.account}
      liveOrdering={capabilities.ordering}
      liveWishlist={capabilities.saved}
      liveNewsletter={capabilities.newsletter}
    >
      {children}
    </StorefrontDocument>
  );
}
