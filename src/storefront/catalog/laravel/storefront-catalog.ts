import 'server-only';

import {createStorefrontLaravelHttp} from '../../../platform/server/laravel-http';
import {
  publicMediaPhoto,
  publicRecordId,
  readPublicRecordMedia
} from '../../../platform/server/public-media';
import {isRecord} from '../../../platform/server/laravel/errors.mjs';
import type {StorefrontLocaleSettings} from '../../store/locale-settings.js';
import {VF_STORE} from '../../store/store-config.js';
import {formatCatalogMoney} from '../../pricing/catalog-money.ts';
import type {CatalogPrice, LiveCatalogProduct} from '../product';
import {liveCatalogCopy} from '../live-copy.js';
import {
  currentProductPrice,
  loadLiveCategories,
  loadLiveProductPage,
  lookupLiveProduct,
  readLiveProductById
} from './catalog.mjs';
import {catalogPriceRange} from './price.js';
import {localized, liveProductDetails} from './product-details';
import {productOffer, productStock} from '../product/product-offer.ts';
import type {ProductModel, ProductReadResult} from '../product/product-contract.ts';

type CatalogRequest = {
  apiBase: string;
  lang: string;
  settings: StorefrontLocaleSettings;
};

function formatPrice(price: CatalogPrice | null, {lang, settings}: CatalogRequest) {
  if (!price) return liveCatalogCopy(lang, settings).priceUnavailable;
  return formatCatalogMoney(price, lang, settings);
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
  const title = localized(product.name, lang, settings);
  const name = title || product.token;
  const stock = productStock(product);
  return {
    id: product.token,
    laravelId: publicRecordId(product.id),
    name,
    nameKind: title ? ('title' as const) : ('identifier' as const),
    images: catalogImages('product', product.id, product.multimedia, request, name),
    price: formatPrice(currentProductPrice(product.effectiveProductPrice), request),
    stock
  };
}

export async function storefrontCatalog(
  request: CatalogRequest,
  {
    slug,
    page = 1,
    stock,
    sort,
    min,
    max,
    search,
    showCategory = false
  }: {
    slug?: string;
    page?: number;
    stock?: boolean;
    sort?: string;
    min?: number;
    max?: number;
    search?: string;
    showCategory?: boolean;
  } = {}
) {
  const {lang, settings} = request;
  try {
    const http = createStorefrontLaravelHttp(request);
    const searchTerm = search?.trim().slice(0, 255);
    const rawCategories = search === undefined ? await loadLiveCategories(http) : [];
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
    const query: Record<string, string> = {
      'page[page]': String(page),
      'page[itemsPerPage]': String(VF_STORE.shopPageSize),
      ...(sort === 'low' || sort === 'high'
        ? {'sort[price]': sort === 'low' ? 'asc' : 'desc'}
        : {
            [sort === 'newest' ? 'sort[createdAt]' : 'sort[position]']:
              sort === 'newest' ? 'desc' : 'asc',
            'sort[id]': 'asc'
          })
    };
    if (min !== undefined) query.minPriceMinor = String(min);
    if (max !== undefined) query.maxPriceMinor = String(max);
    if (selected) query.categoryId = String(selected.id);
    if (stock) query.inStock = '1';
    if (searchTerm) query.search = searchTerm;
    const [{products, total}, labelCategories, priceRange] = await Promise.all([
      search !== undefined && !searchTerm
        ? {products: [], total: 0}
        : loadLiveProductPage(http, query),
      // Category names are optional in Search. A category API outage should not hide results.
      showCategory && searchTerm ? loadLiveCategories(http).catch(() => []) : rawCategories,
      // The collection-wide maximum is independent of the current category, filters and page.
      search === undefined
        ? loadLiveProductPage(http, {
            'page[page]': '1',
            'page[itemsPerPage]': '1',
            'sort[price]': 'desc'
          })
            .then(result => catalogPriceRange(result.products[0]?.effectiveProductPrice))
            .catch(() => undefined)
        : undefined
    ]);
    const categoryNames = new Map<number, string>();
    if (showCategory) {
      for (const category of labelCategories) {
        const name = localized(category.name, lang, settings).trim();
        if (name) categoryNames.set(category.id, name);
      }
    }
    const cards = products.map(product => {
      const reference = product.productCategory;
      const id = isRecord(reference) ? publicRecordId(reference.id) : undefined;
      const sub = id === undefined ? undefined : categoryNames.get(id);
      return {...card(product, request), sub};
    });
    return {
      kind: 'found',
      catalog: {categories, products: cards, total, page, priceRange}
    } as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

/** Merchant-curated order is supplied by Laravel, including unavailable products. */
export async function storefrontFeaturedProducts(request: CatalogRequest) {
  try {
    const http = createStorefrontLaravelHttp(request);
    const {products} = await loadLiveProductPage(
      http,
      {'page[page]': '1', 'page[itemsPerPage]': String(VF_STORE.shopPageSize)},
      '/api/catalog/featured-products'
    );
    return {kind: 'found', products: products.map(product => card(product, request))} as const;
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

export async function storefrontProduct(
  request: CatalogRequest,
  code: string
): Promise<ProductReadResult> {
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
    const reference = result.product.productCategory;
    const categoryId = isRecord(reference) ? publicRecordId(reference.id) : undefined;
    const categories = categoryId ? await loadLiveCategories(http, false).catch(() => []) : [];
    const category = categories.find(item => item.id === categoryId);
    const slug = category && localized(category.slug, lang, settings);
    const label = category && localized(category.name, lang, settings);
    const model: ProductModel = {
      product,
      details: liveProductDetails(result.product, product.price, lang, settings),
      offer: productOffer(result.product, result.price),
      ...(slug && label ? {category: {slug, label}} : {})
    };
    return {kind: 'found', model};
  } catch {
    return {kind: 'unavailable'} as const;
  }
}

export async function storefrontRecentProducts(request: CatalogRequest, tokens: string[]) {
  const http = createStorefrontLaravelHttp(request);
  const results = await Promise.all(tokens.map(token => lookupLiveProduct(http, token)));

  return results
    .flatMap(result =>
      result.kind === 'found' && result.product.inStock !== false
        ? [card(result.product, request)]
        : []
    )
    .slice(0, 4);
}

export async function storefrontSavedProducts(request: CatalogRequest, ids: number[]) {
  const http = createStorefrontLaravelHttp(request);
  const products: Record<number, ReturnType<typeof card>> = {};
  // Limit concurrent requests while preserving the original wishlist order in the caller.
  for (let offset = 0; offset < ids.length; offset += 6) {
    const records = await Promise.all(
      ids.slice(offset, offset + 6).map(id => readLiveProductById(http, id))
    );
    for (const product of records) {
      if (product && product.id !== undefined) products[product.id] = card(product, request);
    }
  }
  return products;
}

export type SavedCatalogProducts = Awaited<ReturnType<typeof storefrontSavedProducts>>;
