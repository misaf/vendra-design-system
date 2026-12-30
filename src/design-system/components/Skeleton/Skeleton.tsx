'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';

// Static shape classes keep the measured standalone bundle budget intact.
const base =
  'ag-skel tw:component:block tw:component:relative tw:component:overflow-hidden tw:component:bg-sunken';
const shapes = {
  text: 'ag-skel--text tw:component:h-[14px] tw:component:rounded-xs',
  circle: 'ag-skel--circle tw:component:size-[48px] tw:component:rounded-[50%]',
  arch: 'ag-skel--arch tw:component:w-full tw:component:aspect-[4/5] tw:component:rounded-[var(--radius-arch)]',
  block: 'ag-skel--block tw:component:w-full tw:component:h-[120px] tw:component:rounded-md'
};
const text = `${base} ${shapes.text}`;

export interface SkeletonProps extends Omit<RootAttributes<HTMLElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLElement>;
  /** card = ProductCard-shaped preset (arch image + 3 text lines) */
  shape?: keyof typeof shapes | 'card';
  width?: number | string;
  height?: number | string;
  /** Number of lines for shape="text"; the last line is shorter */
  lines?: number;
  radius?: number | string;
  className?: string;
  style?: React.CSSProperties;
}

// Loading placeholders: text lines, a shape (`block`, `circle`, `arch`) or a whole product `card`.
// Hidden from screen readers; the shimmer stops with reduced motion.
export function Skeleton({
  shape = 'text',
  width,
  height,
  lines = 1,
  radius,
  className = '',
  style,
  ref,
  ...rest
}: SkeletonProps) {
  if (shape === 'card')
    return (
      <div
        {...rest}
        ref={ref as React.Ref<HTMLDivElement>}
        aria-hidden="true"
        className={`ag-skel-card tw:component:flex tw:component:flex-col tw:component:gap-3 ${className}`.trim()}
        style={{width, ...style}}
      >
        <span className={`${base} ${shapes.arch} tw:component:mb-1`}></span>
        <span className={text} style={{width: '70%', height: 20}}></span>
        <span className={text} style={{width: '45%'}}></span>
        <span className={text} style={{width: '30%'}}></span>
      </div>
    );
  if (shape === 'text')
    return (
      <div
        {...rest}
        ref={ref as React.Ref<HTMLDivElement>}
        aria-hidden="true"
        className={`ag-skel-lines tw:component:flex tw:component:flex-col tw:component:gap-2 ${className}`.trim()}
        style={{width, ...style}}
      >
        {Array.from({length: Math.max(1, lines)}, (_, i) => (
          <span
            key={i}
            className={text}
            style={{
              height,
              borderRadius: radius,
              width: lines > 1 && i === lines - 1 ? '60%' : undefined
            }}
          ></span>
        ))}
      </div>
    );
  return (
    <span
      {...rest}
      ref={ref as React.Ref<HTMLSpanElement>}
      aria-hidden="true"
      className={`${base} ${shapes[shape] ?? `ag-skel--${shape} tw:component:rounded-sm`} ${className}`.trim()}
      style={{
        width,
        height: height ?? (shape === 'circle' ? width : undefined),
        borderRadius: radius,
        ...style
      }}
    ></span>
  );
}
