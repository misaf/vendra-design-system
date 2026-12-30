'use client';

import React from 'react';
import {Icon} from '../Icon/Icon.jsx';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface DetailListRow {
  /** Lucide icon name, decorative */
  icon?: string;
  label: React.ReactNode;
  value: React.ReactNode;
}

export interface DetailListProps extends Omit<RootAttributes<HTMLDListElement>, 'children'> {
  /** The dl. */
  ref?: React.Ref<HTMLDListElement>;
  rows: (DetailListRow | null | false)[];
  className?: string;
  style?: React.CSSProperties;
}

// Label / value pairs as a <dl>. Icons are decorative (aria-hidden) in --text-accent; values wrap anywhere (long addresses, references).
export function DetailList({rows = [], className = '', style, ref, ...rest}: DetailListProps) {
  return (
    <dl
      {...rest}
      ref={ref}
      className={`ag-dl tw:component:m-0 tw:component:flex tw:component:flex-col tw:component:gap-3 tw:component:font-body ${className}`.trim()}
      style={style}
    >
      {rows
        .filter((row): row is DetailListRow => Boolean(row))
        .map((row, i) => (
          <div
            key={i}
            className={`ag-dl__row tw:component:min-w-0${row.icon ? ' ag-dl__row--icon' : ''}`}
          >
            <dt className="ag-dl__label tw:component:flex tw:component:items-center tw:component:gap-2 tw:component:text-sm tw:component:text-quiet">
              {row.icon && <Icon name={row.icon} size={18} color="var(--text-accent)" />}
              {row.label}
            </dt>
            <dd className="ag-dl__value tw:component:m-[2px_0_0] tw:component:text-body tw:component:wrap-anywhere tw:component:min-w-0">
              {row.value}
            </dd>
          </div>
        ))}
    </dl>
  );
}
