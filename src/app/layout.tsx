import {loadLocaleSettings} from '../platform/locale/server-settings';
import type {ReactNode} from 'react';
import {StorefrontDocument} from './_document/StorefrontDocument';
import {liveJournalEnabled, storefrontApiBase} from '../platform/server/catalog-mode';
import {VF_STORE} from '@storefront/src/storefront/store/store-config.js';
import './_styles/tailwind.css';
import '@storefront/src/design-system/storefront.css';
import './_styles/custom.css';
import '@storefront/src/app/globals.css';

export default async function Layout({children}: {children: ReactNode}) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  return (
    <StorefrontDocument
      localeSettings={settings}
      tenant={VF_STORE.tenant}
      live={Boolean(await storefrontApiBase())}
      liveJournal={liveJournalEnabled()}
    >
      {children}
    </StorefrontDocument>
  );
}
