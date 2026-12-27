'use client';

import React, {useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {StorefrontBagItems} from './components/StorefrontBagItems/StorefrontBagItems.jsx';
import {useRefreshLiveBagCount} from '../LiveBagCount';
import {updateLiveBag} from '../laravel/update-live-bag';

export function LiveBagItems({bag, copy, format, name, formatQuantity, onUpdated, onGuest}) {
  const refreshBagCount = useRefreshLiveBagCount();
  const writing = useRef(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(null);

  async function change(productId, quantity) {
    if (writing.current) return;
    writing.current = true;
    setPending(true);
    setError(null);
    try {
      const result = await updateLiveBag(bag.customerId, productId, quantity);
      if (result.kind === 'updated') onUpdated(result.bag);
      else if (result.kind === 'guest') onGuest();
      else setError(copy[result.code] ? result.code : 'failed');
    } finally {
      writing.current = false;
      setPending(false);
      void refreshBagCount?.();
    }
  }

  return (
    <>
      {error && <Alert tone="danger" title={copy[error]} />}
      <StorefrontBagItems
        lines={bag.lines.map(line => ({
          id: line.productId,
          name: name(line.name) || copy.unavailable,
          nameKind: /** @type {const} */ ('title'),
          price: line.unitAmount === null ? '' : format(line.unitAmount * line.quantity),
          qty: line.quantity,
          quantityMax: 99,
          unavailable: line.unitAmount === null,
          unavailableLabel: copy.unavailable,
          busy: pending,
          setQty: quantity => void change(line.productId, quantity),
          remove: () => void change(line.productId, 0)
        }))}
        removeLabel={copy.remove}
        quantityLabels={{value: copy.quantity, decrease: copy.decrease, increase: copy.increase}}
        formatQuantity={formatQuantity}
      />
    </>
  );
}
