import 'server-only';

import {loadLocaleSettings} from '../../platform/locale/server-settings';
import {storefrontApiBase} from '../../platform/server/catalog-mode';
import {createStorefrontLaravelHttp} from '../../platform/server/laravel-http';
import {
  loadLiveCategories,
  readLiveProductRecordById
} from '../../storefront/catalog/laravel/catalog.mjs';
import {localized} from '../../storefront/catalog/laravel/product-details';
import {vfLiveRouteSegment, vfRouteUrl} from '../../storefront/shell/routing.js';
import {VF_STORE} from '../../storefront/store/store-config.js';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';

const noStore = {'Cache-Control': 'no-store'};

function legacyProductId(slug: string) {
  try {
    const id = Number(/^(\d+)(?:-|$)/.exec(decodeURIComponent(slug))?.[1]);
    return Number.isSafeInteger(id) && id > 0 ? id : undefined;
  } catch {
    return undefined;
  }
}

async function legacyListingUrl(
  apiBase: string,
  lang: string,
  settings: StorefrontLocaleSettings,
  query: URLSearchParams,
  base: string
) {
  const category = query.get('category')?.trim();
  const stock = query.get('availability') === 'in-stock';
  const search = query.get('search')?.trim();
  let cat: string | undefined;
  if (category && category !== 'all') {
    const catalog = createStorefrontLaravelHttp({apiBase, lang});
    const categories = await loadLiveCategories(catalog);
    const match =
      categories.find(record => record.slug[lang] === category) ??
      categories.find(record => Object.values(record.slug).includes(category));
    cat = localized(match?.slug, lang, settings);
    if (!vfLiveRouteSegment(cat)) return null;
  }

  if (search && !cat && !stock && query.get('sort') !== 'newest')
    return vfRouteUrl({view: 'search', lang, q: search.slice(0, 255), live: true}, base);

  // The legacy listing defaulted to newest, whereas Shop defaults to featured.
  return vfRouteUrl({view: 'shop', lang, cat, stock, sort: 'newest', live: true}, base);
}

export async function legacyCatalogRedirect(
  request: Request,
  {locale: lang, slug}: {locale: string; slug?: string}
) {
  const settings = await loadLocaleSettings(VF_STORE.tenant);
  const apiBase = await storefrontApiBase();
  if (!apiBase || !settings.languages.includes(lang))
    return new Response(null, {status: 404, headers: noStore});

  const base = (process.env.NEXT_PUBLIC_VF_BASE_PATH ?? '') + '/';
  try {
    let location: string | null;
    if (slug === undefined) {
      location = await legacyListingUrl(
        apiBase,
        lang,
        settings,
        new URL(request.url).searchParams,
        base
      );
    } else {
      const id = legacyProductId(slug);
      const catalog = id === undefined ? null : createStorefrontLaravelHttp({apiBase, lang});
      const product =
        catalog && id !== undefined ? await readLiveProductRecordById(catalog, id) : null;
      location =
        product && vfLiveRouteSegment(product.token)
          ? vfRouteUrl({view: 'product', lang, id: product.token, live: true}, base)
          : null;
    }

    return location
      ? new Response(null, {status: 308, headers: {...noStore, Location: location}})
      : new Response(null, {status: 404, headers: noStore});
  } catch {
    return new Response('The catalog is temporarily unavailable.', {status: 503, headers: noStore});
  }
}
