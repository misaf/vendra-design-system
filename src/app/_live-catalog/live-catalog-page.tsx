import 'server-only';
import {notFound} from 'next/navigation';
import type {ReactNode} from 'react';
import {localized, liveProductDetails} from '../../storefront/catalog/laravel/product-details';
import {ProductDetails} from '../../storefront/catalog/product/components/StorefrontProductHeading/ProductDetails';
import {
  currentProductPrice,
  loadLiveCategories,
  loadLiveProducts,
  lookupLiveProduct
} from '../../storefront/catalog/laravel/catalog.mjs';
import type {StorefrontLocaleSettings} from '../../storefront/store/locale-settings.js';
import {vfLocale, vfLocalize} from '../../storefront/store/store-config.js';
import {createLaravelHttp} from '../../platform/server/laravel-http';

const copy = {
  en: {
    catalog: 'Flower catalog',
    empty: 'No products are available in this selection.',
    stock: 'In stock',
    soldOut: 'Sold out',
    priceUnavailable: 'Price unavailable',
    restricted: 'Online ordering is unavailable.',
    error: 'The catalog is temporarily unavailable.',
    retry: 'Try again',
    all: 'All flowers',
    categories: 'Categories'
  },
  fa: {
    catalog: 'فهرست گل‌ها',
    empty: 'در این بخش محصولی موجود نیست.',
    stock: 'موجود',
    soldOut: 'ناموجود',
    priceUnavailable: 'قیمت در دسترس نیست',
    restricted: 'ثبت سفارش آنلاین در دسترس نیست.',
    error: 'فهرست محصولات موقتاً در دسترس نیست.',
    retry: 'تلاش دوباره',
    all: 'همهٔ گل‌ها',
    categories: 'دسته‌بندی‌ها'
  },
  ar: {
    catalog: 'كتالوج الزهور',
    empty: 'لا توجد منتجات في هذه المجموعة.',
    stock: 'متوفر',
    soldOut: 'نفد المخزون',
    priceUnavailable: 'السعر غير متاح',
    restricted: 'الطلب عبر الإنترنت غير متاح.',
    error: 'الكتالوج غير متاح مؤقتًا.',
    retry: 'حاول مرة أخرى',
    all: 'كل الزهور',
    categories: 'الفئات'
  }
};

function liveRouteKey(segment: string) {
  const key = decodeURIComponent(segment);
  // Next may supply an already percent-encoded param for a dynamic localized URL.
  try {
    return decodeURIComponent(key);
  } catch {
    return key;
  }
}

function productPrice(
  price: ReturnType<typeof currentProductPrice>,
  lang: string,
  settings: StorefrontLocaleSettings
) {
  if (!price) return vfLocalize(copy, lang, settings).priceUnavailable;
  const {amount, currency} = price;
  if (currency === 'IRT') {
    const locale = vfLocale(lang, settings);
    const value = new Intl.NumberFormat(locale.tag).format(amount);
    return value + ' ' + vfLocalize({en: 'Toman', fa: 'تومان', ar: 'تومان'}, lang, settings);
  }
  return new Intl.NumberFormat(lang, {style: 'currency', currency}).format(amount);
}

function liveCatalogRequest(
  base: string,
  lang: string,
  segment: string,
  settings: StorefrontLocaleSettings
) {
  const strings = vfLocalize(copy, lang, settings);
  const storePath = (process.env.NEXT_PUBLIC_VF_BASE_PATH || '') + '/' + lang;
  const shell = (title: string, body: ReactNode, heading: ReactNode = <h1>{title}</h1>) => (
    <main className="vf-live-catalog">
      <title>{title}</title>
      <nav aria-label={strings.catalog}>
        <a href={storePath + '/shop/'}>{strings.catalog}</a>
        {settings.languages
          .filter(code => code !== lang)
          .map(code => (
            <span key={code}>
              {' · '}
              <a
                href={(process.env.NEXT_PUBLIC_VF_BASE_PATH || '') + '/' + code + '/shop/'}
                lang={code}
              >
                {vfLocale(code).switchName?.replace(/^[^,،]+[,،] */, '') || vfLocale(code).label}
              </a>
            </span>
          ))}
      </nav>
      {heading}
      {body}
    </main>
  );
  const retryPath = storePath + '/' + (segment ? segment + '/' : '');
  const unavailable = () => shell(strings.error, <a href={retryPath}>{strings.retry}</a>);
  const transport = {
    base,
    storefrontOrigin: process.env.VF_ORIGIN?.trim() || undefined,
    locale: lang
  };
  return {strings, storePath, shell, unavailable, transport};
}

function liveCatalogHttp(transport: Parameters<typeof createLaravelHttp>[0]) {
  try {
    return createLaravelHttp(transport);
  } catch {
    return null;
  }
}

export async function liveProductPage(
  base: string,
  lang: string,
  code: string,
  settings: StorefrontLocaleSettings
) {
  const {strings, shell, unavailable, transport} = liveCatalogRequest(
    base,
    lang,
    'product/' + code,
    settings
  );
  const catalog = liveCatalogHttp(transport);
  if (!catalog) return unavailable();
  const result = await lookupLiveProduct(catalog, liveRouteKey(code));
  if (result.kind === 'missing') notFound();
  if (result.kind === 'unavailable') return unavailable();
  const {product, price} = result;
  const details = liveProductDetails(product, productPrice(price, lang, settings), lang, settings);
  return shell(
    details.name,
    <>
      <p>
        <bdi>{product.token}</bdi>
      </p>
      <p>{strings.restricted}</p>
    </>,
    <ProductDetails
      product={details}
      stock={<span>{product.inStock ? strings.stock : strings.soldOut}</span>}
    />
  );
}

export async function liveCatalogPage(
  base: string,
  lang: string,
  segment: string,
  fallback: boolean,
  settings: StorefrontLocaleSettings
) {
  if (fallback) notFound();
  const {strings, storePath, shell, unavailable, transport} = liveCatalogRequest(
    base,
    lang,
    segment,
    settings
  );
  const [view, key = ''] = segment.split('/');
  if (view && view !== 'shop') return shell(strings.catalog, <p>{strings.restricted}</p>);
  const catalogPath = storePath + '/shop/';

  const catalog = liveCatalogHttp(transport);
  if (!catalog) return unavailable();
  const categories = await loadLiveCategories(catalog).catch(() => null);
  if (!categories) return unavailable();
  const slug = liveRouteKey(key);
  const category =
    slug && categories.find(record => [record.slug.en, record.slug.fa].includes(slug));
  if (key && !category) notFound();
  const products = await loadLiveProducts(
    catalog,
    category ? {categoryId: String(category.id)} : {}
  ).catch(() => null);
  if (!products) return unavailable();
  const href = (record: (typeof categories)[number]) =>
    catalogPath + encodeURIComponent(localized(record.slug, lang, settings)) + '/';
  return shell(
    (category && localized(category.name, lang, settings)) || strings.catalog,
    <>
      {categories.length > 0 && (
        <nav aria-label={strings.categories}>
          <ul>
            <li>
              <a href={catalogPath}>{strings.all}</a>
            </li>
            {categories
              .filter(record => localized(record.slug, lang, settings))
              .map(record => (
                <li key={record.id}>
                  <a href={href(record)}>
                    {localized(record.name, lang, settings) ||
                      localized(record.slug, lang, settings)}
                  </a>
                </li>
              ))}
          </ul>
        </nav>
      )}
      {products.length ? (
        <ul>
          {products.map(product => (
            <li key={product.token}>
              <a href={storePath + '/product/' + encodeURIComponent(product.token) + '/'}>
                {localized(product.name, lang, settings) || product.token}
              </a>
              {' · '}
              {productPrice(currentProductPrice(product.latestProductPrice), lang, settings)}
            </li>
          ))}
        </ul>
      ) : (
        <p>{strings.empty}</p>
      )}
      <p>{strings.restricted}</p>
    </>
  );
}
