import 'server-only';

import {cookies} from 'next/headers';
import type {ComponentType} from 'react';
import {CatalogNotice} from '../../storefront/catalog/CatalogNotice.jsx';
import {liveCatalogCopy} from '../../storefront/catalog/live-copy.js';
import {LiveCustomerSession} from '../../storefront/customer/sign-in/LiveCustomerSession.jsx';
import {liveCustomerCopy} from '../../storefront/customer/sign-in/live-copy';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {requireLocale} from '../../platform/locale/route-locale';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {
  browserCustomerSession,
  customerSessionCookie,
  restoreBrowserCustomer
} from '../../platform/server/browser-customer-session';
import {liveOrderHistoryEnabled, storefrontApiBase} from '../../platform/server/catalog-mode';
import {renderDemoScreen, renderLiveScreen} from './route-page';

export function customerPage(view: 'signin' | 'account', DemoScreen: ComponentType) {
  return async function Page({params}: {params: Promise<{locale: string}>}) {
    const settings = await loadLocaleSettings(VF_STORE.tenant);
    const lang = requireLocale((await params).locale, settings);
    if (!(await storefrontApiBase()))
      return renderDemoScreen(lang, view, <DemoScreen />, false, settings);

    const backend = browserCustomerSession();
    if (!backend) {
      return renderLiveScreen(
        lang,
        view,
        <CatalogNotice reason="featureUnavailable" />,
        settings,
        liveCatalogCopy(lang, settings).featureUnavailable
      );
    }

    const copy = liveCustomerCopy(lang);
    const session =
      view === 'account'
        ? await restoreBrowserCustomer(
            (await cookies()).get(customerSessionCookie)?.value,
            backend.client
          )
        : null;

    return renderLiveScreen(
      lang,
      view,
      <LiveCustomerSession
        view={view}
        session={session}
        copy={copy}
        orderHistory={view === 'account' && liveOrderHistoryEnabled()}
      />,
      settings,
      view === 'signin' ? copy.signIn : copy.account
    );
  };
}
