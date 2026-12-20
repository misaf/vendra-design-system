import type {NextRequest} from 'next/server';
import {VF_STORE} from '../../../storefront/store/store-config.js';
import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {
  browserCustomerSession,
  customerSessionCookie
} from '../../../platform/server/browser-customer-session';
import {liveWishlistEnabled, storefrontApiBase} from '../../../platform/server/catalog-mode';
import {storefrontSavedProducts} from '../../../storefront/catalog/laravel/storefront-catalog';
import {handleBrowserWishlist} from '../../../storefront/customer/laravel/browser-wishlist';

async function wishlist(request: NextRequest) {
  const apiBase = liveWishlistEnabled() ? await storefrontApiBase() : '';
  const locale = request.nextUrl.searchParams.get('locale');
  return handleBrowserWishlist(
    request,
    request.cookies.get(customerSessionCookie)?.value,
    apiBase ? browserCustomerSession() : null,
    apiBase,
    locale === null
      ? undefined
      : async items => {
          const settings = await loadLocaleSettings(VF_STORE.tenant);
          const lang = settings.languages.includes(locale) ? locale : settings.defaultLanguage;
          return storefrontSavedProducts(
            {apiBase, lang, settings},
            items.map(item => item.sellableId)
          );
        }
  );
}

export {wishlist as GET, wishlist as POST, wishlist as DELETE};
