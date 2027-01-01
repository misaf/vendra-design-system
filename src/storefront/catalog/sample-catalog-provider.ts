import type {
  CatalogModel,
  CatalogProduct,
  CatalogProvider,
  CatalogQuery
} from './catalog-contract.ts';
import type {StorefrontLocaleSettings} from '../store/locale-settings.js';
import {VF_CHIPS, VF_UNDER_PRICE} from './shop-filters.js';
import {
  VF_PRODUCTS,
  vfProductBadge,
  vfProductImage,
  vfProductSub,
  vfSearchProducts
} from './catalog.js';
import {VF_ZONES} from '../delivery/delivery-zones.js';
import {vfDeliverableOn, vfDeliveryDays} from '../delivery/delivery-schedule.js';
import {vfSeparator, vfMoney} from '../pricing/formatting.js';
import {VF_STORE, vfFeatures, vfCopyLanguage, vfLocale, vfLocalize} from '../store/store-config.js';
import {VF_CATEGORY_COPY, VF_SHOP_OCCASIONS, VF_SHOP_OCCASION_COPY} from './categories.js';
import {vfDayMonth, vfDayName} from '../delivery/time.js';
import {page as pageItems} from './pagination.js';
import {VF_CATEGORY_SLUGS} from './product-categories.js';
import {vfCopy} from './shop/copy.js';

export function createSampleCatalogProvider(
  lang: string,
  settings: StorefrontLocaleSettings
): CatalogProvider {
  const language = vfCopyLanguage(lang, settings);
  const locale = vfLocale(lang, settings);
  const fa = language === 'fa';
  const n = (value: number) =>
    new Intl.NumberFormat(locale.tag, {useGrouping: false, numberingSystem: locale.digits}).format(
      value
    );
  const copy = vfCopy({lang, localeSettings: settings, n});
  const categoryLabels = vfLocalize(VF_CATEGORY_COPY, lang, settings) as Record<string, string>;
  const occasionLabels = vfLocalize(VF_SHOP_OCCASION_COPY, lang, settings) as Record<
    string,
    string
  >;
  const card = (product: (typeof VF_PRODUCTS)[number]): CatalogProduct => ({
    id: product.id,
    name: product.id,
    images: [vfProductImage(product, language)],
    price: vfMoney(product.price, locale.code.split('-')[0], locale),
    sub: vfProductSub(product, lang),
    stock: product.stock,
    badge: vfProductBadge(product, language),
    tracking: {id: product.id, cat: product.cat, price: product.price}
  });
  return {
    read(input: CatalogQuery): CatalogModel {
      const days = vfDeliveryDays(VF_ZONES[0].id);
      const dayLabel = (day: (typeof days)[number]) =>
        vfDayName(day, lang) + vfSeparator(fa) + vfDayMonth(day.date, lang);
      const priceMax =
        Math.ceil(
          Math.max(...VF_PRODUCTS.map((p: (typeof VF_PRODUCTS)[number]) => p.price ?? 0)) / 100000
        ) * 100000;
      const quickFilters = VF_CHIPS.filter(([id]) => id !== 'same' || vfFeatures().sameDay).map(
        ([id]) => ({id, ...(id === 'under3' ? {priceLimit: VF_UNDER_PRICE} : {})})
      );
      const query = {
        ...input,
        sort: input.sort === 'newest' ? ('featured' as const) : input.sort,
        filters: input.filters.filter(id => quickFilters.some(filter => filter.id === id)),
        date: days.some(day => day.iso === input.date && !day.soldOut && !day.pastCutoff)
          ? input.date
          : '',
        min: input.min ?? 0,
        max: input.max ?? priceMax
      };
      const extra = (product: (typeof VF_PRODUCTS)[number]) =>
        (product.price === null
          ? query.min === 0 && query.max === priceMax
          : product.price >= query.min && product.price <= query.max) &&
        (!query.stock || product.inStock !== false) &&
        (query.occasion === 'all' || product.occasions.includes(query.occasion)) &&
        (!query.date || vfDeliverableOn(product, query.date));
      const inCategory = (product: (typeof VF_PRODUCTS)[number]) =>
        !query.category || product.cat === query.category;
      let list =
        query.view === 'search'
          ? vfSearchProducts(query.search)
          : (VF_PRODUCTS as (typeof VF_PRODUCTS)[number][])
              .filter(inCategory)
              .filter(extra)
              .filter(product =>
                query.filters.every(id => VF_CHIPS.find(chip => chip[0] === id)?.[1](product))
              );
      if (query.sort === 'low')
        list = [...list].sort((a, b) => (a.price ?? Infinity) - (b.price ?? Infinity));
      if (query.sort === 'high')
        list = [...list].sort((a, b) => (b.price ?? -Infinity) - (a.price ?? -Infinity));
      const paged = pageItems(list, query.page, VF_STORE.shopPageSize);
      const categories = ['all', ...VF_CATEGORY_SLUGS]
        .filter(
          id =>
            id === 'all' ||
            id === query.category ||
            VF_PRODUCTS.some((product: (typeof VF_PRODUCTS)[number]) => product.cat === id)
        )
        .map(id => ({
          slug: id === 'all' ? undefined : id,
          label: categoryLabels[id],
          active: id === (query.category ?? 'all'),
          count: VF_PRODUCTS.filter(
            (product: (typeof VF_PRODUCTS)[number]) =>
              (id === 'all' || product.cat === id) && extra(product)
          ).length
        }));
      return {
        query,
        categories,
        capabilities: {
          stock: true,
          categoryChange: 'refine',
          defaultOrder: 'featured',
          sorts: ['featured', 'low', 'high'],
          quickFilters,
          price: {max: priceMax, step: 100000},
          priceBounds: 'fixed',
          occasions: ['all', ...VF_SHOP_OCCASIONS].map(value => ({
            value,
            label: value === 'all' ? categoryLabels.all : occasionLabels[value]
          })),
          dates: [
            {value: '', label: copy.anyDay},
            ...days.map(day => ({
              value: day.iso,
              label:
                dayLabel(day) +
                (day.soldOut
                  ? vfSeparator(fa) + copy.soldOut
                  : day.pastCutoff
                    ? vfSeparator(fa) + copy.closed
                    : ''),
              disabled: day.soldOut || day.pastCutoff
            }))
          ],
          searchTerms: 'merchandising',
          saved: 'local'
        },
        state:
          query.preview === 'loading'
            ? 'loading'
            : query.preview === 'error'
              ? 'failed'
              : list.length
                ? 'ready'
                : 'empty',
        products: (query.view === 'search' ? list : paged.items).map(card),
        paging: {
          kind: query.view === 'search' ? 'none' : 'cumulative',
          page: paged.page,
          size: VF_STORE.shopPageSize,
          total: list.length,
          shown: paged.shown
        }
      };
    }
  };
}
