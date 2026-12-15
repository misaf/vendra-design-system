import {startTransition, useOptimistic} from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfLocalize} from '../../store/store-config.js';
import {vfCopy} from './copy.js';

export function useLiveSearch(props, {products, total, page}) {
  const shell = vfShellNavigation(props, 'search');
  const vfAnnouncement = useStorefrontPage(props, 'search');
  const copy = vfCopy(shell);
  const hint = vfLocalize(
    {en: 'Product name or code', fa: 'نام یا کد محصول', ar: 'اسم المنتج أو رمزه'},
    shell.lang,
    shell.localeSettings
  );
  const route = props.routeInfo;
  const [query, setQuery] = useOptimistic(route.q || '');
  const setQ = q => {
    startTransition(() => {
      setQuery(q);
      props.go({...route, q, page: 1}, true);
    });
  };

  return {
    ...shell,
    vfAnnouncement,
    t: {
      ...shell.t,
      ...copy,
      ph: hint,
      noneP: hint,
      tryAgain: copy.labels.tryAnotherSearch,
      browse: copy.labels.browseTheShop
    },
    q: query,
    setQ,
    clearSearch: () => {
      setQ('');
      VF_NAV.focusById('vf-q');
    },
    closeHref: shell.href.shop,
    hasResults: products.length > 0,
    noResults: !!route.q?.trim() && products.length === 0,
    countLabel: copy.resultCount(total),
    livePaging: {route, page, total},
    results: products.map(product => ({
      ...product,
      ...shell.productLink(product.id),
      image: product.images[0]
    }))
  };
}
