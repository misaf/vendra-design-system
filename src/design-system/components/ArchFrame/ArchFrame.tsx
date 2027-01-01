'use client';

import React from 'react';
import {Picture} from '../Picture/Picture.tsx';
import {cx} from '../../utils/cx.js';

import type {DataAttributes} from '../../utils/root-attributes.js';
import type {Photo} from '../Picture/Picture.tsx';

export interface ArchFrameProps extends React.HTMLAttributes<HTMLDivElement>, DataAttributes {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** A URL or a photo object with srcSet, AVIF/WebP sources and a placeholder (see Picture) */
  src?: Photo;
  /** The width the frame shows at; applied when the photo has candidates */
  sizes?: string;
  /** The first photos a page shows: load at once, at high priority (Picture). Default lazy. */
  priority?: boolean;
  /** Required for real images; '' marks decorative */
  alt?: string;
  /** Aspect ratio; circle is always 1/1. fill = no ratio, 100% of the parent's height (split panels where the text column sets the height) */
  ratio?: '4/5' | '3/4' | '4/3' | '1/1' | 'fill';
  /** With ratio="fill": floor height when the parent is short, e.g. "320px" */
  minHeight?: string | number;
  /** petal (default) or product (studio backdrop). */
  tone?: 'petal' | 'product';
  /** thumb = 44–56px list thumbnail (search results, order history): smaller arch radius, no placeholder label. Set width on style. */
  size?: 'thumb';
  /** arch = rounded top (--radius-arch) · circle · soft = 8px frame for dense grids */
  shape?: 'arch' | 'circle' | 'soft';
  /** Striped linen placeholder when there is no src. Default true */
  placeholder?: boolean;
  /** Small monospace-style caption inside the placeholder, e.g. "Bouquet photo" */
  placeholderLabel?: React.ReactNode;
  /** 6px page-coloured border, for overlapping hero collages */
  ring?: boolean;
  /** Scale the image 1.04 on hover (480ms ease-out); off with reduced motion */
  zoomOnHover?: boolean;
  objectPosition?: string;
  /** Overlays (badges, buttons) positioned inside the frame */
  children?: React.ReactNode;
}

const ARCH_RATIOS: Partial<Record<NonNullable<ArchFrameProps['ratio']>, string>> = {
  '4/5': '4 / 5',
  '3/4': '3 / 4',
  '4/3': '4 / 3',
  '1/1': '1 / 1'
};

// The brand's image window: an arch (or circle, soft or square) on --radius-arch, with a
// striped placeholder until `src` (a URL or a photo object, see Picture) is set. `ratio="fill"` stretches to the parent's height.
export function ArchFrame({
  src,
  sizes,
  priority,
  alt = '',
  ratio = '4/5',
  shape = 'arch',
  placeholder = true,
  placeholderLabel,
  ring,
  minHeight,
  tone = 'petal',
  size,
  zoomOnHover,
  objectPosition,
  children,
  className = '',
  style,
  ...rest
}: ArchFrameProps) {
  const fill = ratio === 'fill' && shape !== 'circle';
  const aspectRatio =
    shape === 'circle'
      ? '1 / 1'
      : fill
        ? undefined
        : ARCH_RATIOS[ratio] || ratio.replace('/', ' / ');
  const thumb = size === 'thumb';
  const classes = cx(
    'ag-arch tw:component:block',
    'ag-arch--' + shape,
    ring && 'ag-arch--ring',
    fill && 'ag-arch--fill',
    tone === 'product' && 'ag-arch--product',
    thumb && 'ag-arch--thumb',
    zoomOnHover && 'ag-arch--zoom',
    className
  );
  return (
    <div
      className={classes}
      style={{aspectRatio, minHeight: fill ? minHeight : undefined, ...style}}
      {...rest}
    >
      {src ? (
        <Picture
          image={src}
          sizes={sizes}
          alt={alt}
          priority={priority}
          style={objectPosition ? {objectPosition} : undefined}
        />
      ) : placeholder ? (
        <span className="ag-arch__ph" role={alt ? 'img' : undefined} aria-label={alt || undefined}>
          {thumb ? null : placeholderLabel}
        </span>
      ) : null}
      {children}
    </div>
  );
}
