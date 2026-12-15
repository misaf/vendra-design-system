import 'server-only';

import {createStorefrontLaravelHttp} from '../../../platform/server/laravel-http';
import {
  publicMediaPhoto,
  publicRecordId,
  readPublicRecordMedia
} from '../../../platform/server/public-media';
import {isRecord} from '../../../platform/server/laravel/errors.mjs';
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

function catalogImages(
  owner: 'product' | 'category',
  id: unknown,
  media: unknown,
  request: CatalogRequest,
  label: string
) {
  if (!Array.isArray(media)) return [];
  return media.flatMap(record => {
    const alt =
      isRecord(record) && isRecord(record.alt)
        ? localized(record.alt, request.lang, request.settings) || label
        : label;
    const image = publicMediaPhoto(owner, id, record, {apiBase: request.apiBase, alt});
    return image ? [image] : [];
  });
}

function card(product: LiveCatalogProduct, request: CatalogRequest) {
  const {lang, settings} = request;
  const name = localized(product.name, lang, settings) || product.token;
  const stock: {status: 'in' | 'out'} | undefined =
    typeof product.inStock === 'boolean' ? {status: product.inStock ? 'in' : 'out'} : undefined;
  return {
    id: product.token,
    name,
    images: catalogImages('product', product.id, product.multimedia, request, name),
    price: formatPrice(currentProductPrice(product.latestProductPrice), request),
    stock
  };
}

export async function storefrontCatalog(request: CatalogRequest, slug?: string) {
  const {lang, settings} = request;
  try {
    const http = createStorefrontLaravelHttp(request);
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
          image: catalogImages('category', category.id, category.multimedia, request, label)[0]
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
    const http = createStorefrontLaravelHttp(request);
    const result = await lookupLiveProduct(http, code);
    if (result.kind !== 'found') return result;
    const id = publicRecordId(result.product.id);
    const media = result.product.multimedia;
    // JSON-LD products carry relationship IDs. Fetch the gallery's variants together.
    const gallery =
      id && Array.isArray(media) && media.some(reference => typeof reference === 'string')
        ? await readPublicRecordMedia(http, 'product', id).catch(() => media)
        : media;
    const product = card({...result.product, multimedia: gallery}, request);
    return {
      kind: 'found',
      product,
      details: liveProductDetails(result.product, product.price, lang, settings)
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}
