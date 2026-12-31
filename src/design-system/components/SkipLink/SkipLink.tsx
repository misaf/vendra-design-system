'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import type {DataAttributes} from '../../utils/root-attributes.js';

export interface SkipLinkProps
  extends React.AnchorHTMLAttributes<HTMLAnchorElement>, DataAttributes {
  /** The link. */
  ref?: React.Ref<HTMLAnchorElement>;
  /** Target landmark. Default "#main" */
  href?: string;
  /** Localised label, e.g. "Skip to content" / «رفتن به محتوا» */
  children: React.ReactNode;
}

// First element in <body>. Hidden until focused; moves focus to the target (adds tabindex="-1" if needed) without touching the URL.
export function SkipLink({
  href = '#main',
  children,
  className = '',
  onClick,
  ...rest
}: SkipLinkProps) {
  const focusTarget = (event: React.MouseEvent<HTMLAnchorElement>) => {
    onClick?.(event);
    if (event.defaultPrevented || !href.startsWith('#')) return;
    const target = document.getElementById(href.slice(1));
    if (!target) return;
    event.preventDefault();
    if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
    target.focus();
  };
  return (
    <a
      href={href}
      className={cx(
        'ag-skip tw:component:inline-flex tw:component:items-center tw:component:min-h-tap tw:component:box-border tw:component:rounded-control tw:component:font-body tw:component:text-sm tw:component:font-medium',
        className
      )}
      onClick={focusTarget}
      {...rest}
    >
      {children}
    </a>
  );
}
