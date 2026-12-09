import 'server-only';

import {createLaravelHttp} from '../../../platform/server/laravel-http';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {vfLocale, vfLocalize} from '../../store/store-config.js';
import type {CatalogPrice, LiveCatalogProduct} from '../product';
import {liveCatalogCopy} from '../live-copy.js';
import {
  currentProductPrice,
  loadLiveCategories,
  loadLiveProducts,
  lookupLiveProduct
} from './catalog.mjs';
import {localized, liveProductDetails} from './product-details';

type CatalogRequest = {
  apiBase: string;
  lang: string;
  settings: StorefrontLocaleSettings;
};

function catalogHttp({apiBase, lang}: CatalogRequest) {
  // Laravel resolves the tenant by Origin. Never send an unscoped catalog request or
  // derive its tenant from the visitor's host, cookies, or query string.
  const storefrontOrigin = process.env.VF_ORIGIN?.trim();
  if (!storefrontOrigin) throw new Error('Missing storefront Origin');
  const origin = new URL(storefrontOrigin);
  if (!['http:', 'https:'].includes(origin.protocol) || origin.username || origin.password)
    throw new Error('Invalid storefront Origin');
  return createLaravelHttp({base: apiBase, storefrontOrigin, locale: lang});
}

function formatPrice(price: CatalogPrice | null, {lang, settings}: CatalogRequest) {
  if (!price) return liveCatalogCopy(lang, settings).priceUnavailable;
  const {amount, currency} = price;
  const {tag, digits} = vfLocale(lang, settings);
  if (currency === 'IRT') {
    const value = new Intl.NumberFormat(tag, {numberingSystem: digits}).format(amount);
    return value + ' ' + vfLocalize({en: 'Toman', fa: 'تومان', ar: 'تومان'}, lang, settings);
  }
  return new Intl.NumberFormat(tag, {style: 'currency', currency, numberingSystem: digits}).format(
    amount
  );
}

function catalogImages(media: unknown, apiBase: string, alt: string) {
  if (!Array.isArray(media)) return [];
  return media.flatMap(record => {
    if (typeof record?.url !== 'string' || !record.url.trim()) return [];
    try {
      const url = new URL(record.url, apiBase.replace(/\/?$/, '/'));
      if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password) return [];
      return [{src: url.href, alt}];
    } catch {
      return [];
    }
  });
}

function card(product: LiveCatalogProduct, request: CatalogRequest) {
  const {lang, settings, apiBase} = request;
  const name = localized(product.name, lang, settings) || product.token;
  const stock: {status: 'in' | 'out'} | undefined =
    typeof product.inStock === 'boolean' ? {status: product.inStock ? 'in' : 'out'} : undefined;
  return {
    id: product.token,
    name,
    images: catalogImages(product.multimedia, apiBase, name),
    price: formatPrice(currentProductPrice(product.latestProductPrice), request),
    stock
  };
}

export async function storefrontCatalog(request: CatalogRequest, slug?: string) {
  const {lang, settings, apiBase} = request;
  try {
    const http = catalogHttp(request);
    const rawCategories = await loadLiveCategories(http);
    const selected =
      slug === undefined
        ? undefined
        : rawCategories.find(category => Object.values(category.slug).includes(slug));
    if (slug !== undefined && !selected) return {kind: 'missing'} as const;

    const categories = rawCategories.flatMap(category => {
      const slug = localized(category.slug, lang, settings);
      if (!slug) return [];
      const label = localized(category.name, lang, settings) || slug;
      return [
        {
          slug,
          label,
          active: category === selected,
          image: catalogImages(category.multimedia, apiBase, label)[0]
        }
      ];
    });
    const products = await loadLiveProducts(
      http,
      selected ? {categoryId: String(selected.id)} : {}
    );
    return {
      kind: 'found',
      catalog: {categories, products: products.map(product => card(product, request))}
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

export async function storefrontProduct(request: CatalogRequest, code: string) {
  const {lang, settings} = request;
  try {
    const result = await lookupLiveProduct(catalogHttp(request), code);
    if (result.kind !== 'found') return result;
    const product = card(result.product, request);
    return {
      kind: 'found',
      product,
      details: liveProductDetails(result.product, product.price, lang, settings)
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}
