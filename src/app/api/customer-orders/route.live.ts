import type {NextRequest} from 'next/server';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {
  browserCustomerSession,
  customerSessionCookie
} from '../../../platform/server/browser-customer-session';
import {liveOrderHistoryEnabled, storefrontApiBase} from '../../../platform/server/catalog-mode';
import {handleBrowserOrders} from '../../../storefront/orders/laravel/browser-orders';
import {VF_STORE} from '../../../storefront/store/store-config.js';

export async function GET(request: NextRequest) {
  const apiBase = liveOrderHistoryEnabled() ? await storefrontApiBase() : '';
  const query = request.nextUrl.searchParams;
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const language = query.get('locale') ?? settings.defaultLanguage;
  const locale = settings.languages.includes(language) ? language : settings.defaultLanguage;
  return handleBrowserOrders(
    query,
    request.cookies.get(customerSessionCookie)?.value,
    apiBase ? browserCustomerSession() : null,
    apiBase,
    locale
  );
}
