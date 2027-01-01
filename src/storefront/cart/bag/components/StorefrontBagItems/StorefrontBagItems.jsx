import React from 'react';
import {Alert} from '../../../../../design-system/components/Alert/Alert.tsx';
import {LineItem} from '../../../../../design-system/components/LineItem/LineItem.jsx';

/** @param {{lines: import('../../../bag-contract.ts').BagItemPresentation<import('../../../../../design-system/components/Picture/Picture.tsx').Photo>[], removeLabel?: string, quantityLabels?: {value?: string, increase: string, decrease: string}, formatQuantity?: (value: number) => string}} props */
export function StorefrontBagItems({lines, removeLabel, quantityLabels, formatQuantity}) {
  return (
    <div
      data-vf-keep-focus
      className="vf-bag-line-list tw:flex tw:flex-col tw:[border-top:1px_solid_var(--border-subtle)]"
    >
      {lines.map((l, $index) => (
        <React.Fragment key={l.id ?? $index}>
          <div className="vf-bag-line tw:[border-bottom:1px_solid_var(--border-subtle)] tw:py-4h tw:px-0">
            <LineItem
              image={l?.image}
              size="lg"
              unavailable={l?.unavailable}
              unavailableLabel={l?.unavailableLabel}
              name={l?.name}
              nameKind={l?.nameKind}
              busy={l?.busy}
              meta={l?.meta}
              note={l?.note}
              price={l?.price}
              quantity={l?.qty}
              quantityMax={l?.quantityMax}
              onQuantityChange={l?.setQty}
              onRemove={l?.remove}
              removeDisabled={l?.busy}
              removeLabel={removeLabel}
              quantityLabels={quantityLabels}
              formatQuantity={formatQuantity}
            />
            {l.priceNotice && <Alert tone="info">{l.priceNotice}</Alert>}
            {l.stockWarning && <Alert tone="warning">{l.stockWarning}</Alert>}
          </div>
        </React.Fragment>
      ))}
    </div>
  );
}
