'use client';

import React from 'react';
import {Icon} from '../../../../design-system/components/Icon/Icon.tsx';
import {cx} from '../../../../design-system/utils/cx.js';
import {dates} from '../../../../design-system/utils/dates.js';
import {format} from '../../../../design-system/utils/format.js';
import {useLocaleConfig, usePageLocale} from '../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useMergedRef} from '../../../../design-system/utils/refs.js';

const ICONS = {in: 'circle-check', low: 'circle-alert', soon: 'calendar', out: 'circle-x'} as const;

import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {Stock} from '../../../../design-system/utils/stock.js';

export interface StockStatusProps extends Omit<RootAttributes<HTMLSpanElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLSpanElement>;
  /** commerce.stockStatus(product): in, low (with count), soon (with ISO date or null) or out */
  stock: Stock;
  /** Render nothing for a product in stock, as product cards do */
  hideInStock?: boolean;
  /** sm for product cards. Default md */
  size?: 'sm' | 'md';
  className?: string;
  style?: React.CSSProperties;
}
/** A product's availability: an icon in the status colour and a short line in the page's language. */

// A product's availability as an icon and a short line: in stock, "Only 2 left", "Back on 12
// October" (Shamsi in Persian) or sold out. Pass commerce.stockStatus(product) as `stock`. Only the
// icon takes the status colour; the words stay in the text colour so they always read. `hideInStock`
// renders nothing for a product in stock (product cards show only what needs attention).
export function StockStatus({
  stock,
  hideInStock,
  size = 'md',
  className,
  style,
  ref,
  ...rest
}: StockStatusProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const language = useLocaleConfig(locale).code;
  const text = useMessages('StockStatus', messages, undefined, locale);
  const availability: Stock = stock && Object.hasOwn(ICONS, stock.status) ? stock : {status: 'in'};
  const {status} = availability;
  if (status === 'in' && hideInStock) return null;
  const date = status === 'soon' && availability.date ? dates.fromIso(availability.date) : null;
  const label =
    status === 'low'
      ? text.low.replace('{count}', format.number(availability.count, language))
      : status === 'soon' && date
        ? text.soonOn.replace('{date}', dates.dayMonth(date, dates.locale(language)))
        : text[status];
  return (
    <span
      {...rest}
      ref={rootRef}
      className={cx(
        'ag-stock tw:component:inline-flex tw:component:items-center tw:component:gap-2 tw:component:font-body tw:component:text-body',
        'ag-stock--' + status,
        'ag-stock--' + size,
        className
      )}
      style={style}
    >
      <Icon name={ICONS[status]} size={size === 'sm' ? 14 : 16} className="ag-stock__icon" />
      {label}
    </span>
  );
}
