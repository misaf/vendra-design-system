'use client';

import React from 'react';
import type {DataAttributes} from '../../utils/root-attributes.js';

const base =
  'ag-badge tw:component:inline-flex tw:component:items-center tw:component:gap-1 tw:component:h-[24px] tw:component:px-2 tw:component:rounded-control tw:component:text-xs tw:component:font-medium tw:component:tracking-[0.06em] tw:component:uppercase tw:component:whitespace-nowrap';

// A static tone map keeps Badge within the small standalone component budget.
const tones = {
  neutral: 'tw:component:bg-muted tw:component:text-secondary',
  accent: 'tw:component:bg-accent-soft tw:component:text-on-soft',
  success: 'tw:component:bg-[var(--success-soft)] tw:component:text-[color:var(--success)]',
  warning: 'tw:component:bg-[var(--warning-soft)] tw:component:text-[color:var(--warning)]',
  info: 'tw:component:bg-[var(--info-soft)] tw:component:text-[color:var(--text-info)]',
  danger: 'tw:component:bg-[var(--danger-soft)] tw:component:text-[color:var(--danger)]',
  solid: 'tw:component:bg-surface-strong tw:component:text-on-strong'
};

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, DataAttributes {
  /** The outer element. */
  ref?: React.Ref<HTMLSpanElement>;
  /** Status tones are shared with Alert and Toast; accent and solid are emphasis tones. */
  tone?: keyof typeof tones;
  children?: React.ReactNode;
}

// A short status label. Uppercase in English, never in Persian.
export function Badge({tone = 'neutral', className = '', children, ...rest}: BadgeProps) {
  return (
    <span
      className={`${base} ag-badge--${tone} ${tones[tone] ?? ''} ${className}`.trim()}
      {...rest}
    >
      {children}
    </span>
  );
}
