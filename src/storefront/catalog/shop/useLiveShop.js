import {useLiveWishlist, wishlistControl} from '../../customer/saved/live-wishlist-context.ts';
import {vfShellNavigation} from '../../shell/navigation.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {liveCatalogCopy} from '../live-copy.js';
import {vfCopy} from './copy.js';

export function useLiveShop(props, {categories, products, total, page}) {
  const wishlist = useLiveWishlist();
  const shell = vfShellNavigation(props, 'shop');
  const vfAnnouncement = useStorefrontPage(props, 'shop');
  const copy = vfCopy(shell);
  const liveCopy = liveCatalogCopy(shell.lang, shell.localeSettings);
  const route = props.routeInfo;
  const current = categories.find(category => category.active);
  const change = patch => props.go({...route, page: 1, ...patch}, true);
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
    chips: products.length || route.stock ? [stockFilter] : [],
    countLabel: copy.designCount(total),
    items: products.map(product => ({
      ...product,
      ...shell.productLink(product.id),
      ...wishlistControl(wishlist, product.laravelId)
    })),
    hasItems: products.length > 0,
    noItems: products.length === 0,
    clear: route.stock ? () => change({stock: false}) : undefined,
    sort: route.sort,
    sortOptions: [copy.sortOptions[0], {value: 'newest', label: liveCopy.newest}],
    setSort: sort => change({sort}),
    livePaging: {route, page, total}
  };
}
