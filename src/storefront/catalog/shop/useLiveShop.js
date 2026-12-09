import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfRouteUrl} from '../../shell/routing.js';
import {VF_STORE} from '../../store/store-config.js';
import {liveCatalogCopy} from '../live-copy.js';
import {page} from '../pagination.js';
import {vfCopy} from './copy.js';

export function useLiveShop(props, {categories, products}) {
  const shell = vfShellNavigation(props, 'shop');
  const vfAnnouncement = useStorefrontPage(props, 'shop');
  const copy = vfCopy(shell);
  const liveCopy = liveCatalogCopy(shell.lang, shell.localeSettings);
  const route = props.routeInfo;
  const current = categories.find(category => category.active);
  const change = patch => props.go({...route, page: 1, ...patch}, true);
  const matchingProducts = route.stock ? products.filter(p => p.stock?.status === 'in') : products;
  const paged = page(matchingProducts, route.page, VF_STORE.shopPageSize);
  const all = {slug: undefined, label: liveCopy.all, active: !current};
  const stockFilter = {
    label: copy.migration.stock,
    on: route.stock,
    toggle: () => change({stock: !route.stock})
  };

  return {
    ...shell,
    vfAnnouncement,
    frame: 'soft',
    t: {
      ...shell.t,
      ...copy,
      eyebrow: current?.label ?? copy.eyebrow,
      emptyP: liveCopy.empty
    },
    migration: copy.migration,
    categories: [all, ...categories].map(category => ({
      label: category.label,
      on: category.active,
      off: !category.active,
      pick: () => props.go({lang: shell.lang, view: 'shop', cat: category.slug, live: true})
    })),
    chips: products.length ? [stockFilter] : [],
    countLabel: copy.designCount(matchingProducts.length),
    items: paged.items.map(product => ({...product, ...shell.productLink(product.id)})),
    hasItems: matchingProducts.length > 0,
    noItems: matchingProducts.length === 0,
    clear: route.stock ? () => change({stock: false}) : undefined,
    showPaging: paged.hasMore,
    paging: {
      shown: paged.shown,
      total: paged.total,
      status: copy.showing(paged.shown, paged.total),
      label: copy.showMore,
      href: vfRouteUrl({...route, page: paged.page + 1})
    }
  };
}
