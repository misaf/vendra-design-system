import 'server-only';

import type {ComponentType} from 'react';
import {CatalogNotice} from '../../storefront/catalog/CatalogNotice.jsx';
import {liveCatalogCopy} from '../../storefront/catalog/live-copy.js';
import PublicSignInScreen from '../../storefront/customer/sign-in/PublicSignInScreen.jsx';
import PublicAccountScreen from '../../storefront/customer/account/PublicAccountScreen.jsx';
import {liveCustomerCopy} from '../../storefront/customer/sign-in/live-copy';
import {VF_STORE} from '../../storefront/store/store-config.js';
import {requireLocale} from '../../platform/locale/route-locale';
import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {browserCustomerSession} from '../../platform/server/browser-customer-session';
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

    return renderLiveScreen(
      lang,
      view,
      view === 'signin' ? (
        <PublicSignInScreen copy={copy} />
      ) : (
        <PublicAccountScreen copy={copy} orderHistory={liveOrderHistoryEnabled()} />
      ),
      settings,
      view === 'signin' ? copy.signIn : copy.account
    );
  };
}
