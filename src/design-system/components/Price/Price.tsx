'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {cx} from '../../utils/cx.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';

export interface PriceProps extends Omit<RootAttributes<HTMLSpanElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLSpanElement>;
  /** The price to pay, formatted by the app: format.money(n, {currency, lang, currencies}) */
  value: React.ReactNode;
  /** The price before a reduction, formatted the same way; struck through, read as "Was …" */
  compareAt?: React.ReactNode;
  /** sm, md (1rem) or lg (the product page). Default: the surrounding font size */
  size?: 'sm' | 'md' | 'lg';
  className?: string;
  style?: React.CSSProperties;
}

// A price, formatted by the app (format.money with the tenant's currency). `compareAt` is the price
// before a reduction: struck through and read first, with "Was" and "Now" for screen readers, which
// do not announce strikethrough. Without `size` the font size follows the surrounding text.
export function Price({value, compareAt, size, className, style, ref, ...rest}: PriceProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages('Price', messages, undefined, locale);
  return (
    <span
      {...rest}
      ref={rootRef}
      className={cx(
        'ag-price tw:component:inline-flex tw:component:flex-wrap tw:component:items-baseline tw:component:tabular-nums',
        size && 'ag-price--' + size,
        compareAt ? 'ag-price--sale' : undefined,
        className
      )}
      style={style}
    >
      {compareAt && (
        <s className="ag-price__was">
          <span className="ag-sr-only">{text.was} </span>
          {compareAt}
        </s>
      )}
      {/* Keeps the two prices apart as text; the flex gap spaces them on screen. */}
      {compareAt && ' '}
      <span className="ag-price__now">
        {compareAt && <span className="ag-sr-only">{text.now} </span>}
        {value}
      </span>
    </span>
  );
}
