import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfLocalize} from '../../store/store-config.js';
import {vfCopy} from './copy.js';

export function useLiveSearch(props, products) {
  const shell = vfShellNavigation(props, 'search');
  const vfAnnouncement = useStorefrontPage(props, 'search');
  const copy = vfCopy(shell);
  const hint = vfLocalize(
    {en: 'Product name or code', fa: 'نام یا کد محصول', ar: 'اسم المنتج أو رمزه'},
    shell.lang,
    shell.localeSettings
  );
  const query = props.routeInfo.q || '';
  const text = query.trim().toLocaleLowerCase(shell.lang);
  const setQ = q => props.go({view: 'search', lang: shell.lang, q}, true);
  const results = !text
    ? []
    : products.filter(product =>
        [product.id, product.name].some(value => value.toLocaleLowerCase(shell.lang).includes(text))
      );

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
    hasResults: results.length > 0,
    noResults: !!text && results.length === 0,
    countLabel: copy.resultCount(results.length),
    results: results.map(product => ({
      ...product,
      ...shell.productLink(product.id),
      image: product.images[0]
    }))
  };
}
