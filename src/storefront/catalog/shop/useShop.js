import React from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {useListImpressions, vfSelectItem} from '../../../platform/browser/list-tracking.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {catalogQuery} from '../catalog-query.ts';
import {useCatalogFavorite} from '../useCatalogFavorite.js';
import {formatCatalogMoney} from '../../pricing/catalog-money.ts';
import {liveCatalogCopy} from '../live-copy.js';

const reportShopFilter = (track, filterId, value, on) =>
  track?.event('filter', {filter_id: filterId, value, action: on ? 'add' : 'remove'});

/** @param {import('../catalog-contract.ts').CatalogProvider} reader */
export function useShop(props, reader) {
  const track = useStorefrontAnalytics();
  const [filterOpen, setFilterOpen] = React.useState(false);
  const priceTimer = React.useRef(null);
  const vfAnnouncement = useStorefrontPage(props, 'shop');
  React.useEffect(() => {
    const media = window.matchMedia('(width >= 1024px)');
    const closeOnWide = event => {
      if (event.matches) setFilterOpen(false);
    };
    media.addEventListener('change', closeOnWide);
    return () => {
      media.removeEventListener('change', closeOnWide);
      clearTimeout(priceTimer.current);
    };
  }, []);
  const S = vfShellNavigation(props, 'shop');
  const C = vfCopy(S);
  const catalogCopy = liveCatalogCopy(S.lang, S.localeSettings);
  const route = vfPageRoute(props);
  const model = reader.read(catalogQuery('shop', route));
  const {query, capabilities, products, categories, paging, state} = model;
  const favorite = useCatalogFavorite(capabilities.saved, props.store);
  useListImpressions(
    track,
    'shop',
    state === 'ready'
      ? products.flatMap(product => (product.tracking ? [product.tracking] : []))
      : []
  );
  const change = patch => {
    const next = {
      ...route,
      view: 'shop',
      lang: S.lang,
      cat: query.category ?? (capabilities.categoryChange === 'refine' ? 'all' : undefined),
      sort: query.sort,
      stock: query.stock,
      min: query.min,
      max: query.max,
      filters: query.filters,
      occasion: query.occasion,
      date: query.date,
      page: 1,
      ...patch
    };
    if (props.go) props.go(next, true);
    else location.href = vfRouteUrl(next);
  };
  const priceMax = capabilities.price?.max;
  const price = [
    Math.min(query.min ?? 0, priceMax ?? 0),
    Math.min(query.max ?? priceMax ?? 0, priceMax ?? 0)
  ];
  const range = capabilities.price;
  const formatPrice = range?.currency
    ? value =>
        formatCatalogMoney(
          {amount: value / range.minorUnitsPerMajor, currency: range.currency},
          S.lang,
          S.localeSettings
        )
    : S.m;
  const optionalBounds = capabilities.priceBounds === 'optional';
  const priceActive = optionalBounds
    ? query.min !== undefined || query.max !== undefined
    : !!range && (price[0] > 0 || price[1] < priceMax);
  const clearPrice = optionalBounds ? {min: undefined, max: undefined} : {min: 0, max: priceMax};
  const filters = [];
  if (capabilities.occasions && query.occasion !== 'all')
    filters.push({
      id: 'occasion',
      label: capabilities.occasions.find(option => option.value === query.occasion)?.label,
      remove: () => change({occasion: 'all'})
    });
  if (priceActive)
    filters.push({
      id: 'price',
      label: range
        ? formatPrice(query.min ?? 0) + ' – ' + formatPrice(query.max ?? priceMax)
        : C.migration.price,
      remove: () => change(clearPrice)
    });
  if (capabilities.dates && query.date)
    filters.push({
      id: 'date',
      label: C.deliversOn.replace(
        '{day}',
        capabilities.dates.find(option => option.value === query.date)?.label ?? ''
      ),
      remove: () => change({date: ''})
    });
  if (capabilities.stock && query.stock)
    filters.push({id: 'stock', label: C.migration.stock, remove: () => change({stock: false})});
  const clearFilters = () => {
    change({...clearPrice, stock: false, occasion: 'all', date: ''});
    if (!filterOpen) VF_NAV.focusById('vf-shop-count');
  };
  const clear = () =>
    change({
      filters: [],
      cat: capabilities.categoryChange === 'refine' ? 'all' : undefined,
      sort: 'featured',
      ...clearPrice,
      stock: false,
      occasion: 'all',
      date: ''
    });
  const setStock = value => {
    reportShopFilter(track, 'stock', undefined, !!value);
    change({stock: value});
  };
  const setPrice = ([min, max]) => {
    change(
      optionalBounds
        ? {min: min === 0 ? undefined : min, max: max === priceMax ? undefined : max}
        : {min, max}
    );
    clearTimeout(priceTimer.current);
    priceTimer.current = setTimeout(
      () => reportShopFilter(track, 'price', min + '-' + max, true),
      800
    );
  };
  const dateOptions = capabilities.dates;
  const quickFilters = capabilities.quickFilters.map(({id, priceLimit}) => {
    if (id === 'stock')
      return {label: C.migration.stock, on: query.stock, toggle: () => setStock(!query.stock)};
    const on = query.filters.includes(id);
    return {
      label: C.chipLabels[id].replace('{price}', S.m(priceLimit ?? 0)),
      on,
      toggle: () => {
        reportShopFilter(track, id, undefined, !on);
        change({
          filters: on ? query.filters.filter(value => value !== id) : [...query.filters, id]
        });
      }
    };
  });
  return {
    ...S,
    vfAnnouncement,
    migration: C.migration,
    filterOpen,
    openFilters: () => setFilterOpen(true),
    closeFilters: () => setFilterOpen(false),
    filterCapabilities: capabilities,
    activeFilters: filters.map(filter => ({
      id: filter.id,
      label: filter.label,
      onRemove: () => {
        filter.remove();
        if (filters.length === 1) VF_NAV.focusById('vf-shop-count');
      }
    })),
    clearFilters,
    filtersLabel: filters.length
      ? C.migration.filters + ' (' + S.n(filters.length) + ')'
      : C.migration.filters,
    price,
    priceMax,
    priceStep: capabilities.price?.step,
    priceLabels: {min: S.fa ? 'حداقل' : 'Minimum', max: S.fa ? 'حداکثر' : 'Maximum'},
    formatPrice,
    setPrice,
    occasionOptions: capabilities.occasions?.map(option => ({
      label: option.label,
      on: query.occasion === option.value,
      pick: () => {
        reportShopFilter(track, 'occasion', option.value, option.value !== 'all');
        change({occasion: option.value});
      }
    })),
    date: query.date,
    dateOptions,
    setDate: value => {
      reportShopFilter(track, 'date', value || undefined, !!value);
      change({date: value});
    },
    showResults: C.showResults.replace('{count}', C.designCount(paging.total)),
    inStock: query.stock,
    setStock,
    loading: state === 'loading',
    failed: state === 'failed',
    retry: () => (route.demo ? change({demo: undefined}) : location.reload()),
    frame: props.frame ?? 'soft',
    t: {
      ...S.t,
      ...C,
      ...(model.heading && {titleA: model.heading, titleB: undefined}),
      eyebrow: categories.find(category => category.active && category.slug)?.label ?? C.eyebrow,
      ...(paging.kind === 'window' && {emptyP: catalogCopy.empty})
    },
    categories: categories.map(category => ({
      label: category.label,
      count: category.count === undefined ? undefined : S.n(category.count),
      on: category.active,
      off: !category.active,
      pick: () => {
        reportShopFilter(track, 'category', category.slug ?? 'all', !!category.slug);
        if (capabilities.categoryChange === 'navigate')
          props.go({
            ...route,
            lang: S.lang,
            view: 'shop',
            cat: category.slug,
            sort: query.sort,
            stock: query.stock,
            min: query.min,
            max: query.max,
            page: 1
          });
        else change({cat: category.slug ?? 'all'});
      }
    })),
    chips: quickFilters,
    sort: query.sort,
    setSort: sort => change({sort}),
    sortOptions: capabilities.sorts.map(value =>
      value === 'featured' && capabilities.defaultOrder === 'position'
        ? {value, label: catalogCopy.position}
        : (C.sortOptions.find(option => option.value === value) ?? {
            value,
            label: catalogCopy.newest
          })
    ),
    countLabel: C.designCount(paging.total),
    paging: {
      shown: paging.shown,
      total: paging.total,
      status: C.showing(paging.shown, paging.total),
      label: C.showMore,
      href: vfRouteUrl({...route, view: 'shop', lang: S.lang, page: paging.page + 1}),
      onClick: event => {
        if (!props.go) return;
        event.preventDefault();
        const first = paging.shown;
        change({page: paging.page + 1});
        setTimeout(() => {
          const links = document.querySelectorAll('.vf-shop-product-grid .ag-product__link');
          if (links[first]) /** @type {HTMLElement} */ (links[first]).focus();
        }, 0);
      }
    },
    showPaging: paging.kind === 'cumulative' && paging.total > paging.size,
    windowPaging:
      paging.kind === 'window' && (state === 'ready' || state === 'empty')
        ? {route, page: paging.page, total: paging.total, size: paging.size}
        : undefined,
    hasItems: state === 'ready',
    noItems: state === 'empty',
    clear: paging.kind === 'cumulative' ? clear : filters.length ? clearFilters : undefined,
    items: products.map((product, index) => ({
      ...product,
      ...S.productLink(product.id, {date: query.date}),
      ...favorite(product),
      select: product.tracking ? vfSelectItem(track, 'shop', product.tracking, index) : undefined
    }))
  };
}
