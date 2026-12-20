import {storefrontPage, renderLiveScreen} from '@storefront/src/app/_routing/route-page';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {requireLocale} from '../../../platform/locale/route-locale';
import {browserCustomerSession} from '../../../platform/server/browser-customer-session';
import {liveWishlistEnabled, storefrontApiBase} from '../../../platform/server/catalog-mode';
import SavedScreen from '../../../storefront/customer/saved/SavedScreen.jsx';
import LiveSavedScreen from '../../../storefront/customer/saved/LiveSavedScreen.jsx';
import {liveWishlistCopy} from '../../../storefront/customer/saved/live-copy';
import {VF_STORE} from '../../../storefront/store/store-config.js';

const savedPage = storefrontPage('saved', SavedScreen);

export default async function Page(props: Parameters<typeof savedPage>[0]) {
  if (!liveWishlistEnabled() || !(await storefrontApiBase()) || !browserCustomerSession())
    return savedPage(props);
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale((await props.params).locale, settings);
  return renderLiveScreen(
    lang,
    'saved',
    <LiveSavedScreen />,
    settings,
    liveWishlistCopy(lang, settings).title
  );
}
