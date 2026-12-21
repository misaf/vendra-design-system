'use client';

import React, {createContext, useContext, useEffect, useState, useSyncExternalStore} from 'react';
import type {ReactNode} from 'react';
import {vfAssetBase} from '../../platform/browser/environment.js';
import {createLiveBagCount} from './live-bag-count';

const BagCount = createContext<ReturnType<typeof createLiveBagCount> | null>(null);
const emptyCount = () => 0;
const subscribeToEmptyCount = () => () => {};

export function useLiveBagCount() {
  const store = useContext(BagCount);
  return useSyncExternalStore(
    store?.subscribe ?? subscribeToEmptyCount,
    store?.getSnapshot ?? emptyCount,
    emptyCount
  );
}

export function useRefreshLiveBagCount() {
  return useContext(BagCount)?.refresh;
}

export function LiveBagCount({children}: {children: ReactNode}) {
  const [store] = useState(() =>
    createLiveBagCount(async signal => {
      if (document.visibilityState === 'hidden') return null;
      const response = await fetch(vfAssetBase() + 'api/customer-ordering/?action=bag-count', {
        cache: 'no-store',
        redirect: 'error',
        signal
      });
      return response.ok ? response.json() : null;
    })
  );

  useEffect(() => {
    const refresh = () => void store.refresh();
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') store.clear();
      else refresh();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }
    refresh();
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', refresh);
    window.addEventListener('popstate', refresh);
    window.addEventListener('pagehide', store.clear);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('popstate', refresh);
      window.removeEventListener('pagehide', store.clear);
      window.removeEventListener('pageshow', onPageShow);
      store.clear();
    };
  }, [store]);

  return <BagCount.Provider value={store}>{children}</BagCount.Provider>;
}
