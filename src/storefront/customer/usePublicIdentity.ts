'use client';
import {useCallback, useEffect, useRef, useState} from 'react';
import {flushSync} from 'react-dom';
import {vfAssetBase} from '../../platform/browser/environment.js';
import type {CustomerAccess} from './customer-contract.ts';
import {readCustomerIdentity} from './customer-session-client.ts';

export function usePublicIdentity() {
  const endpoint = vfAssetBase() + 'api/customer-session/';
  const [identity, setIdentity] = useState<CustomerAccess>({kind: 'loading'});
  const active = useRef<AbortController | null>(null);
  const clear = useCallback(() => {
    active.current?.abort();
    active.current = null;
    setIdentity({kind: 'loading'});
  }, []);
  const refresh = useCallback(() => {
    clear();
    if (document.visibilityState === 'hidden') return;
    const controller = new AbortController();
    active.current = controller;
    void readCustomerIdentity(endpoint, controller.signal).then(result => {
      if (!controller.signal.aborted) setIdentity(result);
    });
  }, [clear, endpoint]);
  useEffect(() => {
    const timer = setTimeout(refresh, 0);
    const hide = () => flushSync(clear);
    const visibility = () => (document.visibilityState === 'hidden' ? hide() : refresh());
    const show = (event: PageTransitionEvent) => {
      if (event.persisted) refresh();
    };
    document.addEventListener('visibilitychange', visibility);
    window.addEventListener('pagehide', hide);
    window.addEventListener('pageshow', show);
    window.addEventListener('focus', refresh);
    return () => {
      clearTimeout(timer);
      active.current?.abort();
      document.removeEventListener('visibilitychange', visibility);
      window.removeEventListener('pagehide', hide);
      window.removeEventListener('pageshow', show);
      window.removeEventListener('focus', refresh);
    };
  }, [clear, refresh]);
  const expiresAt = identity.kind === 'customer' ? identity.expiresAt : undefined;
  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(refresh, Math.max(0, Date.parse(expiresAt) - Date.now()));
    return () => clearTimeout(timer);
  }, [expiresAt, refresh]);
  return {identity, refresh, endpoint};
}
