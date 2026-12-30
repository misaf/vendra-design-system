'use client';

import React from 'react';
import type {DataAttributes} from '../../utils/root-attributes.js';
import {cardBase, cardVariants} from './card-styles.ts';

export interface CardProps extends React.HTMLAttributes<HTMLDivElement>, DataAttributes {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** default = warm white + hairline; sunken = linen fill; raised = soft shadow */
  variant?: keyof typeof cardVariants;
  padding?: number | string;
  children?: React.ReactNode;
}

// A plain surface: default (white with a hairline), `sunken` or `raised`. `padding` takes px (number) or any CSS length.
export function Card({
  variant = 'default',
  padding = 24,
  className = '',
  style,
  children,
  ...rest
}: CardProps) {
  return (
    <div
      className={`${cardBase} ${variant === 'default' ? '' : `ag-card--${variant}`} ${cardVariants[variant] ?? cardVariants.default} ${className}`.trim()}
      style={{padding, ...style}}
      {...rest}
    >
      {children}
    </div>
  );
}
