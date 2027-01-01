'use client';

import React from 'react';
import {Link} from '../../../../design-system/utils/card-interactions.ts';
import {ArchFrame} from '../../../../design-system/components/ArchFrame/ArchFrame.tsx';
import {Price} from '../../../../design-system/components/Price/Price.tsx';
import {cx} from '../../../../design-system/utils/cx.js';

import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {Photo} from '../../../../design-system/components/Picture/Picture.tsx';

export interface OrderSummaryLine {
  name: React.ReactNode;
  /** Localized product titles may wrap and use body typography. */
  nameKind?: 'identifier' | 'title';
  /** Renders the name as <a href> */
  href?: string;
  onClick?: React.ComponentProps<typeof Link>['onClick'];
  /** A URL or a photo object (see Picture), shown as a thumbnail */
  image?: Photo;
  /** e.g. "Generous · × 1" */
  meta?: React.ReactNode;
  /** Card message — italic in EN, upright in FA */
  note?: React.ReactNode;
  /** The line total, formatted by the app (format.money); shown as a Price */
  total?: React.ReactNode;
}
export interface OrderSummarySum {
  label: React.ReactNode;
  /** The amount, formatted by the app; shown as a Price (a discount row's "−…" too) */
  value: React.ReactNode;
  /** Grand total row */ strong?: boolean;
}
export interface OrderSummaryProps extends Omit<RootAttributes<HTMLElement>, 'title' | 'children'> {
  /** The section. */
  ref?: React.Ref<HTMLElement>;
  lines: OrderSummaryLine[];
  sums?: OrderSummarySum[];
  title?: React.ReactNode;
  /** Heading element for the title. Default h2 */
  titleAs?: 'h2' | 'h3' | 'div';
  /** Optional label for a collapsed list of items. Totals remain visible. */
  itemsDisclosureLabel?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}
/** <ul> of lines (48px ArchFrame thumb, size="thumb", tone="product") then a <dl> of totals. */

// Lines + totals for order pages and confirmations. Card note: italic in EN, upright in FA (CSS).
// Every amount is a Price, so totals share the product prices' digits and stay whole in RTL.
export function OrderSummary({
  lines = [],
  sums = [],
  title,
  titleAs = 'h2',
  itemsDisclosureLabel,
  className = '',
  style,
  ref,
  ...rest
}: OrderSummaryProps) {
  const Title = titleAs;
  const items = (
    <ul className="ag-osum__lines tw:component:list-none tw:component:m-0 tw:component:p-0">
      {lines.map((line, i) => (
        <li
          key={i}
          className="ag-osum__line tw:component:grid tw:component:grid-cols-[48px_minmax(0,1fr)] tw:component:gap-3 tw:component:items-start tw:component:py-3 tw:component:px-0 tw:component:[border-bottom:var(--border-hair)_solid_var(--border-subtle)]"
        >
          <ArchFrame size="thumb" tone="product" src={line.image} sizes="56px" alt="" />
          <div className="ag-osum__details tw:component:flex tw:component:flex-wrap tw:component:items-start tw:component:gap-3">
            <div className="ag-osum__main tw:component:flex-[1_1_min-content] tw:component:wrap-anywhere">
              <div
                className={cx('ag-osum__name', line.nameKind === 'title' && 'ag-osum__name--title')}
                dir={line.nameKind === 'title' ? 'auto' : undefined}
              >
                {line.href ? (
                  <Link href={line.href} onClick={line.onClick}>
                    {line.name}
                  </Link>
                ) : (
                  line.name
                )}
              </div>
              {line.meta && (
                <div className="ag-osum__meta tw:component:text-sm tw:component:text-quiet tw:component:mt-[2px]">
                  {line.meta}
                </div>
              )}
              {line.note && <div className="ag-osum__note">{line.note}</div>}
            </div>
            {line.total != null && (
              <Price value={line.total} className="ag-osum__total tw:component:flex-none" />
            )}
          </div>
        </li>
      ))}
    </ul>
  );
  return (
    <section
      {...rest}
      ref={ref}
      className={cx('ag-osum tw:component:font-body', className)}
      style={style}
    >
      {title && (
        <Title className="ag-osum__title tw:component:font-display tw:component:font-medium tw:component:text-xl tw:component:leading-tight tw:component:m-0 tw:component:mb-3">
          {title}
        </Title>
      )}
      {itemsDisclosureLabel && lines.length > 0 ? (
        <details className="ag-osum__items">
          <summary>{itemsDisclosureLabel}</summary>
          {items}
        </details>
      ) : (
        items
      )}
      {sums.length > 0 && (
        <dl className="ag-osum__sums tw:component:mt-3 tw:component:mx-0 tw:component:mb-0 tw:component:flex tw:component:flex-col tw:component:gap-2">
          {sums.map((sum, i) => (
            <div key={i} className={cx('ag-osum__sum', sum.strong && 'ag-osum__sum--strong')}>
              <dt>{sum.label}</dt>
              <dd>
                <Price value={sum.value} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
