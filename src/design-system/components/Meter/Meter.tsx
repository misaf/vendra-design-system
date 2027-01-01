'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMergedRef} from '../../utils/refs.js';

export interface MeterProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** What it measures, shown above the bar and naming the meter */
  label?: React.ReactNode;
  value: number;
  /** Default 0 */
  minValue?: number;
  /** The target. Default 100 */
  maxValue?: number;
  /** Replaces the percentage, shown and announced: "3,800,000 of 5,000,000 Toman" */
  valueLabel?: string;
  /** Show the value text beside the label. Default true */
  showValue?: boolean;
  /** The target is reached: the fill takes the success colour */
  done?: boolean;
  id?: string;
  /** Name it when there is no visible `label` */
  'aria-label'?: string;
  'aria-labelledby'?: string;
  className?: string;
  style?: React.CSSProperties;
}

// How far a value is towards a target (role="meter"): the spend left before free delivery, a
// balance towards a discount. The label says what it measures; `valueLabel` replaces the default
// percentage ("3,800,000 of 5,000,000 Toman"). `done` fills it in the success colour once the target
// is reached. Not React Aria's Meter: its "meter progressbar" role fallback fails axe's
// aria-allowed-attr, and every browser the storefront supports knows "meter".
export function Meter({
  label,
  value,
  minValue = 0,
  maxValue = 100,
  valueLabel,
  showValue = true,
  done,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  ref,
  ...rest
}: MeterProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const labelId = React.useId();
  const clamped = Math.min(Math.max(Number(value) || 0, minValue), maxValue);
  const share = maxValue > minValue ? (clamped - minValue) / (maxValue - minValue) : 0;
  const valueText = valueLabel ?? new Intl.NumberFormat(locale, {style: 'percent'}).format(share);
  return (
    <div
      {...rest}
      ref={rootRef}
      role="meter"
      aria-valuenow={clamped}
      aria-valuemin={minValue}
      aria-valuemax={maxValue}
      aria-valuetext={valueText}
      aria-label={ariaLabel}
      aria-labelledby={labelledBy || (label ? labelId : undefined)}
      className={cx(
        'ag-meter tw:component:flex tw:component:flex-col',
        done && 'ag-meter--done',
        className
      )}
      style={style}
    >
      {(label || showValue) && (
        <span className="ag-meter__head tw:component:flex">
          {label && (
            <span id={labelId} className="ag-meter__label">
              {label}
            </span>
          )}
          {showValue && (
            <span className="ag-meter__value" aria-hidden="true">
              {valueText}
            </span>
          )}
        </span>
      )}
      <span className="ag-meter__track tw:component:overflow-hidden">
        <span className="ag-meter__fill" style={{inlineSize: share * 100 + '%'}} />
      </span>
    </div>
  );
}
