'use client';

import React from 'react';
import {ICON_SVGS} from './icon-svgs.js';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface IconProps extends Omit<RootAttributes<HTMLSpanElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLSpanElement>;
  /** Lucide icon name, kebab-case (e.g. "flower-2", "shopping-bag"). */
  name: string;
  /** Pixels at comfortable density (scaled by `--size-scale`), or a CSS length. Default 20. */
  size?: number | string;
  color?: string;
  /** Accessible label; omit for decorative icons. */
  label?: string;
  /** Mirror in RTL. Defaults true for arrows/chevrons. */
  flipRtl?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// Icons come only from the bundled Lucide set (icon-svgs.js) — no network. Unknown names render empty and warn once.
const DIRECTIONAL = [
  'arrow-right',
  'arrow-left',
  'chevron-right',
  'chevron-left',
  'move-right',
  'move-left',
  'undo-2',
  'redo-2'
];
// name → CSS mask url (or null), built once per icon.
const maskCache: Record<string, string | null> = Object.create(null);
const maskUrl = (name: string) => {
  if (name in maskCache) return maskCache[name];
  const svg = Object.hasOwn(ICON_SVGS, name) ? ICON_SVGS[name] : undefined;
  if (!svg)
    console.warn('Icon: "' + name + '" is not in icon-svgs.js — add its SVG from lucide.dev');
  return (maskCache[name] = svg
    ? 'url("data:image/svg+xml,' + encodeURIComponent(svg).replace(/'/g, '%27') + '")'
    : null);
};

// A Lucide icon drawn with a CSS mask, so it takes `color` (currentColor by default). Decorative
// unless `label` is set; arrows and chevrons mirror in RTL unless `flipRtl={false}`. A number
// `size` is pixels at the comfortable density and follows `data-density` (--size-scale).
export function Icon({
  name,
  size = 20,
  color = 'currentColor',
  label,
  flipRtl,
  className = '',
  style,
  ...rest
}: IconProps) {
  const mask = maskUrl(name);
  const flip = flipRtl ?? DIRECTIONAL.includes(name);
  const length = typeof size === 'number' ? `calc(${size}px * var(--size-scale, 1))` : size;
  return (
    <span
      {...rest}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cx(
        'ag-icon tw:component:inline-block tw:component:flex-none',
        flip && 'ag-flip-rtl',
        className
      )}
      style={{
        width: length,
        height: length,
        background: mask ? color : 'transparent',
        WebkitMask: mask ? mask + ' center/contain no-repeat' : undefined,
        mask: mask ? mask + ' center/contain no-repeat' : undefined,
        ...style
      }}
    ></span>
  );
}
