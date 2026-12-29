import React from 'react';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {IconButton} from '../../../../../design-system/components/IconButton/IconButton.tsx';
import {Price} from '../../../../../design-system/components/Price/Price.jsx';
import {QuantityInput} from '../../../../../design-system/components/QuantityInput/QuantityInput.jsx';

export function StorefrontProductPurchase({summary, quantity, save, add}) {
  if (!summary && !quantity && !save && !add) return null;
  return (
    <>
      {summary && (
        <div className="vf-product-selection-summary tw:flex tw:flex-col tw:gap-1">
          <div
            className="vf-product-selection-total tw:max-md:hidden tw:flex tw:flex-wrap tw:items-baseline tw:justify-between tw:gap-2"
            role="status"
            aria-atomic="true"
          >
            <span className="tw:text-sm tw:font-medium">{summary.label}</span>
            <Price value={summary.total} />
          </div>
          {summary.hint && (
            <p className="vf-product-total-hint tw:m-0 tw:text-sm tw:text-quiet">{summary.hint}</p>
          )}
        </div>
      )}
      <div className="tw:flex tw:gap-3 tw:items-center tw:flex-wrap">
        {quantity && (
          <QuantityInput
            value={quantity.value}
            min={1}
            max={quantity.max}
            onChange={quantity.onChange}
            labels={quantity.labels}
            disabled={quantity.disabled}
          />
        )}
        {save && (
          <IconButton
            icon="heart"
            label={save.label}
            variant="secondary"
            size="lg"
            active={save.active}
            onClick={save.onClick}
            className="vf-product-save"
            disabled={save.disabled}
          />
        )}
        {add && (
          <div className="vf-product-add-button tw:max-md:hidden tw:min-w-0 vf-product-add tw:[flex:1_1_260px]">
            <Button
              variant="primary"
              size="lg"
              block={true}
              iconStart="shopping-bag"
              href={add.href}
              onClick={add.onClick}
              loading={add.pending}
              loadingLabel={add.loadingLabel}
              disabled={add.disabled}
            >
              <>{add.label}</>
            </Button>
          </div>
        )}
      </div>
    </>
  );
}
