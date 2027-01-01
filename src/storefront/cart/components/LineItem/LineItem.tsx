'use client';

import React from 'react';
import {Button} from '../../../../design-system/utils/card-interactions.ts';
import {Picture} from '../../../../design-system/components/Picture/Picture.tsx';
import {Price} from '../../../../design-system/components/Price/Price.tsx';
import {QuantityInput} from '../../../../design-system/components/QuantityInput/QuantityInput.tsx';
import {cx} from '../../../../design-system/utils/cx.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {Photo} from '../../../../design-system/components/Picture/Picture.tsx';

export interface LineItemProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** A URL or a photo object (see Picture); sized to the thumbnail */
  image?: Photo;
  name: React.ReactNode;
  nameKind?: 'title' | 'identifier';
  /** e.g. "Classic · 2,400,000 Toman" */
  meta?: React.ReactNode;
  /** e.g. the card message */
  note?: React.ReactNode;
  /** Pre-formatted line total */
  price: string;
  quantity?: number;
  /** Remaining stock available for this line, including its current quantity. */
  quantityMax?: number;
  /** lg only — shows a QuantityInput */
  onQuantityChange?: (n: number) => void;
  /** lg only */
  onRemove?: () => void;
  /** Disable removal while a consumer is serializing cart mutations. */
  removeDisabled?: boolean;
  removeLabel?: string;
  quantityLabels?: {decrease: string; increase: string; value?: string};
  formatQuantity?: (n: number) => string;
  /** lg = bag row (88px thumb, stepper); sm = order summary (44px thumb, "×2") */
  size?: 'lg' | 'sm';
  /** Sold out / discontinued: dims the photo, shows unavailableLabel, hides stepper and price. Keep onRemove so it can be cleared. */
  unavailable?: boolean;
  unavailableLabel?: string;
  /** Quantity change in flight — stepper disabled, row aria-busy */
  busy?: boolean;
  className?: string;
}

// A bag or order row. `size="lg"` (bag) adds the quantity control and Remove; `sm` (summaries)
// shows ×quantity. `unavailable` greys it out and hides the price; `busy` marks it aria-busy.
export function LineItem({
  image,
  name,
  nameKind,
  meta,
  note,
  price,
  quantity,
  quantityMax,
  onQuantityChange,
  onRemove,
  removeDisabled,
  removeLabel,
  quantityLabels,
  formatQuantity = n => String(n),
  size = 'lg',
  unavailable,
  unavailableLabel,
  busy,
  className = '',
  ref,
  ...rest
}: LineItemProps) {
  const text = useMessages('LineItem', messages, {
    remove: removeLabel,
    unavailable: unavailableLabel
  });
  const large = size !== 'sm';
  const thumbWidth = large ? 88 : 44;
  return (
    <div {...rest} ref={ref} className="ag-linewrap tw:component:[container-type:inline-size]">
      <div
        className={cx(
          'ag-line tw:component:grid tw:component:grid-cols-[auto_minmax(0,1fr)_auto] tw:component:font-body tw:component:text-body',
          large
            ? 'ag-line--lg tw:component:gap-4 tw:component:items-start tw:component:py-4'
            : 'ag-line--sm tw:component:gap-3 tw:component:items-center tw:component:py-2',
          unavailable && 'ag-line--unavailable',
          className
        )}
        aria-busy={busy || undefined}
      >
        <span
          className={cx(
            'ag-line__thumb tw:component:relative tw:component:block tw:component:aspect-[4/5] tw:component:rounded-[var(--radius-arch)] tw:component:overflow-hidden tw:component:bg-muted',
            large ? 'tw:component:w-[88px]' : 'tw:component:w-[44px]'
          )}
        >
          {image ? (
            <Picture image={image} sizes={thumbWidth + 'px'} alt="" />
          ) : (
            <span className="ag-product__ph"></span>
          )}
        </span>
        <div className="ag-line__main">
          <div
            className={cx('ag-line__name', nameKind === 'title' && 'ag-line__name--title')}
            dir={nameKind === 'title' ? 'auto' : undefined}
          >
            {name}
          </div>
          {meta && (
            <div className="ag-line__meta tw:component:text-sm tw:component:text-quiet tw:component:mt-[2px]">
              {meta}
            </div>
          )}
          {note && (
            <div className="ag-line__note tw:component:text-sm tw:component:text-secondary tw:component:mt-1">
              {note}
            </div>
          )}
          {unavailable && (
            <div className="ag-line__flag tw:component:inline-flex tw:component:mt-2 tw:component:text-sm tw:component:font-medium tw:component:text-[color:var(--danger)]">
              {text.unavailable}
            </div>
          )}
          {large && (onQuantityChange || onRemove) && (
            <div className="ag-line__actions tw:component:flex tw:component:flex-wrap tw:component:items-center tw:component:gap-y-2 tw:component:gap-x-4 tw:component:mt-3">
              {onQuantityChange && !unavailable && (
                <QuantityInput
                  value={quantity}
                  max={quantityMax}
                  disabled={busy}
                  onChange={onQuantityChange}
                  labels={quantityLabels}
                />
              )}
              {onRemove && (
                <Button className="ag-line__remove" onClick={onRemove} isDisabled={removeDisabled}>
                  {text.remove}
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="ag-line__end tw:component:flex tw:component:flex-col tw:component:items-end tw:component:gap-1 tw:component:text-end">
          {!large && quantity != null && (
            <span className="ag-line__qty">×{formatQuantity(quantity)}</span>
          )}
          {!unavailable && <Price value={price} className="ag-line__price" />}
        </div>
      </div>
    </div>
  );
}
