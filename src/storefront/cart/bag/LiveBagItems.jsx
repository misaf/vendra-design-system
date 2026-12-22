'use client';

import React, {useRef, useState} from 'react';
import {Alert} from '../../../design-system/components/Alert/Alert.jsx';
import {Button} from '../../../design-system/components/Button/Button.jsx';
import {Input} from '../../../design-system/components/Input/Input.jsx';
import {useRefreshLiveBagCount} from '../LiveBagCount';
import {updateLiveBag} from '../laravel/update-live-bag';

export function LiveBagItems({bag, copy, format, name, onUpdated, onGuest}) {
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
      <LiveBagLines
        lines={bag.lines}
        copy={copy}
        format={format}
        name={name}
        renderControls={line => (
          <form
            key={line.quantity}
            className="tw:flex tw:flex-wrap tw:items-end tw:gap-2"
            onSubmit={event => {
              event.preventDefault();
              void change(
                line.productId,
                Number(new FormData(event.currentTarget).get('quantity'))
              );
            }}
          >
            <Input
              label={copy.quantity}
              name="quantity"
              type="number"
              min={1}
              max={99}
              defaultValue={String(line.quantity)}
              required
            />
            <Button type="submit" variant="secondary" disabled={pending}>
              {copy.update}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => void change(line.productId, 0)}
              disabled={pending}
            >
              {copy.remove}
            </Button>
          </form>
        )}
      />
    </>
  );
}

export function LiveBagLines({lines, copy, format, name, renderControls = undefined}) {
  return (
    <ul className="tw:flex tw:flex-col tw:gap-4">
      {lines.map(line => (
        <li key={line.productId} className="tw:flex tw:flex-col tw:gap-2">
          <strong>{name(line.name) || copy.unavailable}</strong>
          <span>
            {line.unitAmount === null ? copy.unavailable : format(line.unitAmount)} ×{' '}
            {line.quantity}
          </span>
          {renderControls?.(line)}
        </li>
      ))}
    </ul>
  );
}
