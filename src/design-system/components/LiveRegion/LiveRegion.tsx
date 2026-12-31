'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface LiveRegionProps extends RootAttributes<HTMLDivElement> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Message to announce. Change it to announce again; clear it (then set) to repeat the same text. */
  children?: React.ReactNode;
  /** polite (default) waits for the reader to finish; assertive interrupts — failures only */
  politeness?: 'polite' | 'assertive';
  atomic?: boolean;
  id?: string;
  className?: string;
}

// Mount once, keep mounted, change children to announce. polite → role="status"; assertive → role="alert" (errors only).
export function LiveRegion({
  children,
  politeness = 'polite',
  atomic = true,
  id,
  className = '',
  ref,
  ...rest
}: LiveRegionProps) {
  return (
    <div
      {...rest}
      ref={ref}
      id={id}
      role={politeness === 'assertive' ? 'alert' : 'status'}
      aria-live={politeness}
      aria-atomic={atomic}
      className={cx('ag-sr-only', className)}
    >
      {children}
    </div>
  );
}
