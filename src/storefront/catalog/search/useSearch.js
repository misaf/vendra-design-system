import React, {startTransition, useOptimistic} from 'react';
import {VF_NAV} from '../../../platform/browser/page-focus.js';
import {vfCopy} from './copy.js';
import {vfShellNavigation} from '../../shell/navigation.js';
import {vfPageRoute, vfRouteUrl} from '../../shell/routing.js';
import {useStorefrontPage} from '../../shell/page-lifecycle.js';
import {vfSelectItem, vfViewList} from '../../../platform/browser/list-tracking.js';
import {useStorefrontAnalytics} from '../../session/useStorefrontAnalytics.js';
import {vfLocalize} from '../../store/store-config.js';
import {catalogQuery} from '../catalog-query.ts';
import {liveCatalogCopy} from '../live-copy.js';

const VF_SEARCH_SETTLE_MS = 1000;

/** @param {import('../catalog-contract.ts').CatalogProvider} reader */
export function useSearch(props, reader) {
  const track = useStorefrontAnalytics();
  const {go, store} = props;
  const route = vfPageRoute(props);
  const [previewQuery, setPreviewQuery] = React.useState(() => route.q || '');
  const committedQuery = go ? route.q || '' : previewQuery;
  const [query, setOptimisticQuery] = useOptimistic(committedQuery);
  const model = reader.read(catalogQuery('search', {...route, q: committedQuery}));
  const {capabilities, products, paging, state} = model;
  const vfAnnouncement = useStorefrontPage(props, 'search');
  const S = vfShellNavigation(props, 'search');
  const C = vfCopy(S);
  const copy = liveCatalogCopy(S.lang, S.localeSettings);
  const merchandising = capabilities.searchTerms === 'merchandising';
  const hint = merchandising
    ? C.ph
    : vfLocalize(
        {en: 'Product name or code', fa: 'نام یا کد محصول', ar: 'اسم المنتج أو رمزه'},
        S.lang,
        S.localeSettings
      );
  const pending = React.useRef(null);
  const listedQuery = React.useRef('');
  const cancelPending = React.useCallback(() => {
    if (pending.current) clearTimeout(pending.current.timer);
    pending.current = null;
  }, []);
  const reportList = React.useCallback(
    (text, records) => {
      const key = text.trim().toLowerCase();
      if (!key || key === listedQuery.current) return;
      listedQuery.current = key;
      const tracked = records.flatMap(product => (product.tracking ? [product.tracking] : []));
      if (tracked.length) vfViewList(track, 'search', tracked);
    },
    [track]
  );
  React.useEffect(() => {
    if (pending.current?.text === committedQuery) return;
    cancelPending();
    reportList(committedQuery, products);
  }, [committedQuery, products, cancelPending, reportList]);
  React.useEffect(() => cancelPending, [cancelPending]);
  const change = (value, delay = VF_SEARCH_SETTLE_MS) => {
    cancelPending();
    if (merchandising && value.trim()) {
      const timer = setTimeout(() => {
        pending.current = null;
        const result = reader.read(catalogQuery('search', {...route, q: value, page: 1}));
        track?.event('search', {search_term: value, results: result.paging.total});
        reportList(value, result.products);
      }, delay);
      pending.current = {text: value, timer};
    }
    if (go)
      startTransition(() => {
        setOptimisticQuery(value);
        go({...route, view: 'search', lang: S.lang, q: value, page: 1}, true);
      });
    else setPreviewQuery(value);
  };
  return {
    ...S,
    vfAnnouncement,
    t: {
      ...S.t,
      ...C,
      ph: hint,
      noneP: merchandising ? C.noneP : hint,
      tryAgain: C.labels.tryAnotherSearch,
      browse: C.labels.browseTheShop,
      failed: copy.error,
      retry: copy.retry
    },
    clearSearch: () => {
      change('');
      VF_NAV.focusById('vf-q');
    },
    closeHref: merchandising
      ? vfRouteUrl({
          ...store?.searchReturn,
          view: store?.searchReturn?.view || 'home',
          lang: S.lang
        })
      : S.href.shop,
    q: query,
    setQ: change,
    empty: merchandising && !query.trim(),
    hasResults: state === 'ready',
    noResults: !!committedQuery.trim() && state === 'empty',
    failed: state === 'failed',
    retry: () => location.reload(),
    countLabel: C.resultCount(paging.total),
    popular: merchandising
      ? C.popularTerms.map(label => ({label, pick: () => change(label, 0)}))
      : [],
    windowPaging:
      paging.kind === 'window' && (state === 'ready' || state === 'empty')
        ? {route, page: paging.page, total: paging.total, size: paging.size}
        : undefined,
    results: products.map((product, index) => ({
      ...product,
      ...S.productLink(product.id),
      select: product.tracking ? vfSelectItem(track, 'search', product.tracking, index) : undefined,
      image: product.images[0]
    }))
  };
}
