'use client';

import React from 'react';
import {Button} from '../Button/Button.tsx';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface LoadMoreProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Items showing now. */
  shown: number;
  /** Items in the whole list (the API's total). */
  total: number;
  /** e.g. "Showing 4 of 6 designs" (Persian digits for fa). */
  status: React.ReactNode;
  /** Button text, e.g. "Show more". */
  label: React.ReactNode;
  /** The next page's URL; the button renders as a link. */
  href?: string;
  /** Loads the next page in place (preventDefault when `href` is set). */
  onClick?: (event: React.MouseEvent) => void;
  /** A page is loading: the button shows a spinner and is disabled. */
  busy?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// "Show more" for a long list: how many of the total are showing, a progress bar, and a button that
// loads the next page. `href` makes the button a real link to the next page (it works without
// JavaScript and for crawlers); `onClick` loads in place. When everything is showing,
// the status and progress remain.
export function LoadMore({
  shown,
  total,
  status,
  label,
  href,
  onClick,
  busy = false,
  className = '',
  style,
  ref,
  ...rest
}: LoadMoreProps) {
  const percent = total > 0 ? Math.min(100, Math.round((shown / total) * 100)) : 100;
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        'ag-loadmore tw:component:flex tw:component:flex-col tw:component:gap-3',
        className
      )}
      style={style}
    >
      <p className="ag-loadmore__status" role="status">
        {status}
      </p>
      <div className="ag-loadmore__bar" aria-hidden="true">
        <span className="ag-loadmore__fill" style={{inlineSize: percent + '%'}} />
      </div>
      {shown < total && (
        <Button variant="secondary" href={href} onClick={onClick} loading={busy}>
          {label}
        </Button>
      )}
    </div>
  );
}
