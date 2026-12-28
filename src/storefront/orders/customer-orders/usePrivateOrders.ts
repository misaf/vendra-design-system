'use client';

import {useEffect, useState} from 'react';
import {flushSync} from 'react-dom';
import {vfAssetBase} from '../../../platform/browser/environment.js';
import {
  decodeOrderHistory,
  decodeOwnedOrder,
  type OrderHistory,
  type OrderRead,
  type OwnedOrder
} from '../order-contract.ts';

type Read = OrderRead<OrderHistory | OwnedOrder>;

type HistorySelection = {kind: 'history'; page: number};
type DetailSelection = {kind: 'detail'; orderId: number};

export function usePrivateOrders(
  customerId: number,
  lang: string,
  selection: HistorySelection
): {result: OrderRead<OrderHistory>; retry: () => void};
export function usePrivateOrders(
  customerId: number,
  lang: string,
  selection: DetailSelection
): {result: OrderRead<OwnedOrder>; retry: () => void};
export function usePrivateOrders(
  customerId: number,
  lang: string,
  selection: HistorySelection | DetailSelection
) {
  const orderId = selection.kind === 'detail' ? selection.orderId : undefined;
  const page = selection.kind === 'history' ? selection.page : undefined;
  const query = new URLSearchParams({locale: lang, customer: String(customerId)});
  if (orderId !== undefined) query.set('order', String(orderId));
  else query.set('page', String(page));
  const url = vfAssetBase() + 'api/customer-orders/?' + query;
  const [snapshot, setSnapshot] = useState<{url: string; result: Read} | null>(null);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let request: AbortController | undefined;
    let expiry: ReturnType<typeof setTimeout> | undefined;
    function abort() {
      request?.abort();
      clearTimeout(expiry);
    }
    function clear() {
      abort();
      setSnapshot(null);
    }
    async function load() {
      clear();
      if (document.visibilityState === 'hidden') return;
      const controller = new AbortController();
      request = controller;
      function publish(result: Read) {
        if (!controller.signal.aborted) setSnapshot({url, result});
      }
      try {
        const response = await fetch(url, {
          cache: 'no-store',
          redirect: 'error',
          signal: controller.signal
        });
        if (!response.ok) {
          publish({
            kind: response.status === 401 ? 'guest' : response.status === 404 ? 'missing' : 'error'
          });
          return;
        }
        const value: unknown = await response.json();
        if (controller.signal.aborted) return;
        const data =
          orderId === undefined
            ? decodeOrderHistory(value, customerId)
            : decodeOwnedOrder(value, customerId, orderId);
        if (!data) {
          publish({kind: 'error'});
          return;
        }
        publish({kind: 'ready', data});
        expiry = setTimeout(
          () => publish({kind: 'guest'}),
          Math.max(0, Date.parse(data.expiresAt) - Date.now())
        );
      } catch {
        publish({kind: 'error'});
      }
    }
    function hide() {
      flushSync(clear);
    }
    function visibility() {
      if (document.visibilityState === 'hidden') hide();
      else void load();
    }
    function show(event: PageTransitionEvent) {
      if (event.persisted) void load();
    }

    void load();
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    window.addEventListener('focus', load);
    return () => {
      abort();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      window.removeEventListener('focus', load);
    };
  }, [url, customerId, orderId, attempt]);

  return {
    result: snapshot?.url === url ? snapshot.result : ({kind: 'loading'} as const),
    retry() {
      setSnapshot(null);
      setAttempt(value => value + 1);
    }
  };
}
