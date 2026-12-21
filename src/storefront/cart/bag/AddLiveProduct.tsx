'use client';

import React, {useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {orderingCopy} from '../../checkout/order-checkout/live-copy';
import {orderingRequest, type Bag} from '../../checkout/order-checkout/ordering-client';
import {useRefreshLiveBagCount} from '../LiveBagCount';

export function AddLiveProduct({
  productId,
  lang,
  href
}: {
  productId: number;
  lang: string;
  href: Record<string, string>;
}) {
  const [state, setState] = useState<'idle' | 'pending' | 'guest' | 'failed' | 'added'>('idle');
  const refreshBagCount = useRefreshLiveBagCount();
  const copy = orderingCopy(lang);

  async function add() {
    setState('pending');
    try {
      const session = await orderingRequest('bag');
      if (session.status === 401) {
        setState('guest');
        return;
      }
      if (!session.ok) throw new Error();
      const {customerId}: Bag = await session.json();
      const response = await orderingRequest('bag', 'PUT', {
        customerId,
        productId,
        quantity: 1,
        add: true
      });
      setState(response.ok ? 'added' : response.status === 401 ? 'guest' : 'failed');
    } catch {
      setState('failed');
    } finally {
      void refreshBagCount?.();
    }
  }

  if (state === 'guest') return <Button href={href.signin}>{copy.signIn}</Button>;
  if (state === 'added') return <Button href={href.bag}>{copy.viewBag}</Button>;
  return (
    <>
      {state === 'failed' && <Alert tone="danger" title={copy.failed} />}
      <Button onClick={add} disabled={state === 'pending'}>
        {copy.add}
      </Button>
    </>
  );
}
