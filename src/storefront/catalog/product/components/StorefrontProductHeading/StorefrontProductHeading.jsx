import React from 'react';
import {Badge} from '../../../../../design-system/components/Badge/Badge.jsx';
import {Button} from '../../../../../design-system/components/Button/Button.jsx';
import {ProductDetails} from './ProductDetails';
import {StockStatus} from '../../../../../design-system/components/StockStatus/StockStatus.jsx';

export function StorefrontProductHeading({
  product,
  nameKind = /** @type {'identifier' | 'title' | undefined} */ (undefined),
  subtitle,
  badge,
  unitPriceLabel,
  stock,
  stockNotice = undefined,
  copyLabel,
  onCopyCode
}) {
  return (
    <ProductDetails
      product={product}
      titleId="vf-product-code"
      titleKind={nameKind}
      titleAction={
        onCopyCode && (
          <Button iconStart="copy" variant="ghost" onClick={onCopyCode}>
            <>{copyLabel}</>
          </Button>
        )
      }
      subtitle={
        <div className="vf-product-category tw:flex tw:flex-wrap tw:gap-2 tw:items-center">
          <span className="vf-product-subtitle tw:text-sm tw:text-quiet">{subtitle}</span>
          {badge && (
            <Badge tone="accent">
              <>{badge}</>
            </Badge>
          )}
        </div>
      }
      priceLabel={unitPriceLabel}
      stock={stockNotice ? <span>{stockNotice}</span> : <StockStatus stock={stock} />}
    />
  );
}
