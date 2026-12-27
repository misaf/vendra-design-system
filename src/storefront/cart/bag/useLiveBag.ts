'use client';

import {useEffect, useState} from 'react';
import {useRefreshLiveBagCount} from '../LiveBagCount';
import {decodeBag} from '../bag-contract';
import {readLiveBag, type Bag} from '../laravel/live-bag';

type BagSnapshot = {kind: 'loading' | 'guest' | 'failed'} | {kind: 'ready'; bag: Bag};

export function useLiveBag({
  onLoaded,
  onExpired
}: {onLoaded?: (bag: Bag) => void; onExpired?: () => void} = {}) {
  const refreshBagCount = useRefreshLiveBagCount();
  const [snapshot, setSnapshot] = useState<BagSnapshot>({kind: 'loading'});
  const [reload, setReload] = useState(0);
  const expiresAt = snapshot.kind === 'ready' ? snapshot.bag.expiresAt : undefined;

  useEffect(() => {
    const controller = new AbortController();
    readLiveBag(controller.signal)
      .then(async response => {
        if (controller.signal.aborted) return;
        if (!response.ok) {
          setSnapshot({kind: response.status === 401 ? 'guest' : 'failed'});
          if (response.status === 401) void refreshBagCount?.();
          return;
        }
        const bag = decodeBag(await response.json());
        if (!bag) throw new Error('Invalid bag response');
        if (controller.signal.aborted) return;
        setSnapshot({kind: 'ready', bag});
        onLoaded?.(bag);
      })
      .catch(() => {
        if (!controller.signal.aborted) setSnapshot({kind: 'failed'});
      });
    return () => controller.abort();
  }, [onLoaded, refreshBagCount, reload]);

  useEffect(() => {
    if (!expiresAt) return;
    const timer = setTimeout(
      () => {
        setSnapshot({kind: 'guest'});
        onExpired?.();
      },
      Math.max(0, Date.parse(expiresAt) - Date.now())
    );
    return () => clearTimeout(timer);
  }, [expiresAt, onExpired]);

  function retryBag() {
    setSnapshot({kind: 'loading'});
    setReload(value => value + 1);
  }

  function replaceBag(bag: Bag) {
    setSnapshot(current => (current === snapshot ? {kind: 'ready', bag} : current));
  }

  function markGuest() {
    setSnapshot(current => (current === snapshot ? {kind: 'guest'} : current));
  }

  return {snapshot, retryBag, replaceBag, markGuest};
}
