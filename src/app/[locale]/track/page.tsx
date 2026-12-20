import {renderLiveScreen, storefrontPage} from '@storefront/src/app/_routing/route-page';
import {requireLocale} from '../../../platform/locale/route-locale';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {browserCustomerSession} from '../../../platform/server/browser-customer-session';
import {liveOrderHistoryEnabled, storefrontApiBase} from '../../../platform/server/catalog-mode';
import {liveOrdersCopy} from '../../../storefront/orders/customer-orders/live-copy';
import {LiveTracking} from '../../../storefront/orders/customer-orders/LiveTracking.jsx';
import TrackScreen from '../../../storefront/orders/tracking/TrackScreen.jsx';
import {VF_STORE} from '../../../storefront/store/store-config.js';

const standardTracking = storefrontPage('track', TrackScreen);

export default async function TrackPage(props: Parameters<typeof standardTracking>[0]) {
  if (!liveOrderHistoryEnabled() || !(await storefrontApiBase()) || !browserCustomerSession())
    return standardTracking(props);

  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = requireLocale((await props.params).locale, settings);
  const {order} = await props.searchParams;
  return renderLiveScreen(
    lang,
    'track',
    <LiveTracking orderId={order === undefined ? null : typeof order === 'string' ? order : ''} />,
    settings,
    liveOrdersCopy(lang, settings).tracking
  );
}
