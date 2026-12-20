import {loadLocaleSettings} from '../../../platform/locale/server-settings';
import {storefrontApiBase} from '../../../platform/server/catalog-mode';
import {storefrontRecentProducts} from '../../../storefront/catalog/laravel/storefront-catalog';
import {
  recentProductLimit,
  recentProductTokens
} from '../../../storefront/catalog/product/live-history.js';
import {VF_STORE, vfLanguage} from '../../../storefront/store/store-config.js';

export async function GET(request: Request) {
  const apiBase = await storefrontApiBase();
  if (!apiBase) return new Response(null, {status: 404});

  const requested = new URL(request.url).searchParams.getAll('token');
  if (requested.length > recentProductLimit) return new Response(null, {status: 400});

  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const lang = vfLanguage(request.headers.get('Accept-Language') ?? '', settings);
  const products = await storefrontRecentProducts(
    {apiBase, lang, settings},
    recentProductTokens(requested)
  );

  return Response.json(products, {headers: {'Cache-Control': 'private, no-store'}});
}
