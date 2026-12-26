import React from 'react';
import {Button} from '../../../../../design-system/components/Button/Button.jsx';
import {Chip} from '../../../../../design-system/components/Chip/Chip.jsx';
import {Dialog} from '../../../../../design-system/components/Dialog/Dialog.jsx';
import {RangeSlider} from '../../../../../design-system/components/RangeSlider/RangeSlider.jsx';
import {Select} from '../../../../../design-system/components/Select/Select.jsx';
import {Switch} from '../../../../../design-system/components/Switch/Switch.jsx';

export function StorefrontShopFilterDialog({
  open,
  onClose,
  onClear,
  labels,
  occasion,
  date,
  price,
  stock
}) {
  return (
    <Dialog
      title={labels.title}
      open={open}
      onClose={onClose}
      footer={
        <div className="vf-shop-dialog-actions tw:w-full tw:flex tw:flex-col tw:gap-2">
          <Button size="lg" block={true} onClick={onClose}>
            <>{labels.show}</>
          </Button>
          <Button variant="ghost" size="lg" block={true} onClick={onClear}>
            <>{labels.clear}</>
          </Button>
        </div>
      }
    >
      <div className="vf-shop-filter-fields tw:flex tw:flex-col tw:gap-4">
        {occasion && (
          <fieldset className="vf-shop-occasions tw:[border:0] tw:p-0 tw:m-0 tw:min-w-0">
            <legend className="ag-field__label tw:p-0 tw:mb-2">
              <>{occasion.label}</>
            </legend>
            <div className="tw:flex tw:flex-wrap tw:gap-2">
              {occasion.options.map((o, $index) => (
                <React.Fragment key={$index}>
                  <Chip selected={o?.on} onClick={o?.pick}>
                    <>{o?.label}</>
                  </Chip>
                </React.Fragment>
              ))}
            </div>
          </fieldset>
        )}
        {date && (
          <Select
            id="vf-shop-date-dialog"
            label={date.label}
            hint={date.hint}
            value={date.value}
            options={date.options}
            onChange={date.onChange}
          />
        )}
        {price && (
          <div className="tw:flex tw:flex-col tw:gap-2">
            <span id="vf-price-label-dialog" className="ag-field__label">
              <>{price.label}</>
            </span>
            <RangeSlider
              labelledBy="vf-price-label-dialog"
              min={price.min}
              max={price.max}
              step={price.step}
              value={price.value}
              onChange={price.onChange}
              formatValue={price.formatValue}
              labels={price.labels}
            />
          </div>
        )}
        {stock && <Switch label={stock.label} checked={stock.checked} onChange={stock.onChange} />}
      </div>
    </Dialog>
  );
}
