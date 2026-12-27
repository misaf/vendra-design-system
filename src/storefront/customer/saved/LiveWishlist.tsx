'use client';

import React, {useCallback, useEffect, useRef, useState, type ReactNode} from 'react';
import {flushSync} from 'react-dom';
import {vfAssetBase} from '../../../platform/browser/environment.js';

import {WishlistContext, type WishlistState} from './live-wishlist-context';
import {decodeWishlist, decodeSavedItem} from '../customer-validation.ts';

export function LiveWishlist({children, locale}: {children: ReactNode; locale?: string}) {
  const endpoint = vfAssetBase() + 'api/customer-wishlist/';
  const [snapshot, setSnapshot] = useState<{locale?: string; state: WishlistState}>({
    locale,
    state: {kind: 'loading'}
  });
  const state: WishlistState = snapshot.locale === locale ? snapshot.state : {kind: 'loading'};
  const [pending, setPending] = useState(false);
  const [writeFailed, setWriteFailed] = useState(false);
  const current = useRef<AbortController | null>(null);
  const writing = useRef(false);

  const invalidate = useCallback(() => {
    current.current?.abort();
    current.current = null;
    writing.current = false;
  }, []);

  const refresh = useCallback(() => {
    invalidate();
    setPending(false);
    setWriteFailed(false);
    setSnapshot({locale, state: {kind: 'loading'}});
    if (document.visibilityState === 'hidden') return;
    const controller = new AbortController();
    current.current = controller;
    const url = locale ? endpoint + '?' + new URLSearchParams({locale}) : endpoint;
    const init = {cache: 'no-store', redirect: 'error', signal: controller.signal} as const;
    void fetch(url, init)
      .then(async (response): Promise<WishlistState> => {
        if (response.status === 401) return {kind: 'guest'};
        if (!response.ok) return {kind: 'failed'};
        const result = decodeWishlist(await response.json());
        return result && (!locale || result.products)
          ? {...result, kind: 'ready'}
          : {kind: 'failed'};
      })
      .catch((): WishlistState => ({kind: 'failed'}))
      .then(next => {
        if (!controller.signal.aborted) setSnapshot({locale, state: next});
      });
  }, [endpoint, invalidate, locale]);

  useEffect(() => {
    // Drop private state on tab changes and on entry to the back-forward cache.
    function hide() {
      invalidate();
      flushSync(() => setSnapshot({locale, state: {kind: 'loading'}}));
    }
    function onVisibilityChange() {
      if (document.visibilityState === 'hidden') hide();
      else refresh();
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) refresh();
    }
    const start = setTimeout(refresh, 0);
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('focus', refresh);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      clearTimeout(start);
      invalidate();
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('focus', refresh);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [invalidate, locale, refresh]);

  const expiresAt = state.kind === 'ready' ? state.expiresAt : undefined;
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(refresh, Math.max(0, Date.parse(expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt, refresh]);

  async function toggle(productId: number) {
    const controller = current.current;
    if (state.kind !== 'ready' || !controller || writing.current) return;
    const {customerId, items} = state;
    const saved = items.find(item => item.sellableId === productId);
    writing.current = true;
    setPending(true);
    setWriteFailed(false);
    try {
      const response = await fetch(endpoint, {
        method: saved ? 'DELETE' : 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify(saved ? {customerId, savedItemId: saved.id} : {customerId, productId}),
        cache: 'no-store',
        redirect: 'error',
        signal: controller.signal
      });
      if (controller.signal.aborted) return;
      if (response.status === 401 || response.status === 409) {
        refresh();
        return;
      }
      if (saved ? response.status !== 204 : response.status !== 200)
        throw new Error('Wishlist write failed');
      const added = saved ? null : decodeSavedItem(await response.json());
      if (
        !saved &&
        (!added || added.sellableId !== productId || items.some(item => item.id === added.id))
      )
        throw new Error('Malformed wishlist result');
      if (controller.signal.aborted) return;
      if (locale && !saved) {
        // A localized saved view must refresh the server-projected cards as well as the IDs.
        refresh();
      } else {
        const next = saved ? items.filter(item => item.id !== saved.id) : [...items, added!];
        setSnapshot({
          locale,
          state: {
            ...state,
            items: next,
            ...(saved && state.products
              ? {
                  products: Object.fromEntries(
                    Object.entries(state.products).filter(([id]) => Number(id) !== productId)
                  )
                }
              : {})
          }
        });
      }
    } catch {
      if (!controller.signal.aborted) setWriteFailed(true);
    } finally {
      if (!controller.signal.aborted) {
        writing.current = false;
        setPending(false);
      }
    }
  }

  return (
    <WishlistContext.Provider value={{state, pending, writeFailed, refresh, toggle}}>
      {children}
    </WishlistContext.Provider>
  );
}
