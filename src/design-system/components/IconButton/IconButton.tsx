'use client';

import React from 'react';
import {Button as AriaButton, Link, type LinkProps as AriaLinkProps} from 'react-aria-components';
import type {VariantProps} from 'tailwind-variants/lite';
import type {ButtonDOMProps} from '../Button/Button.tsx';
import {Icon} from '../Icon/Icon.jsx';
import {iconButtonVariants} from './icon-button-styles.ts';
import {useMergedRef} from '../../utils/refs.js';

type Variants = VariantProps<typeof iconButtonVariants>;

export interface IconButtonProps
  extends ButtonDOMProps, Pick<AriaLinkProps, 'href' | 'target' | 'rel'> {
  variant?: NonNullable<Variants['variant']>;
  size?: NonNullable<Variants['size']>;
  active?: boolean;
  inverse?: boolean;
  /** The button, or the link with `href`. */
  ref?: React.Ref<HTMLButtonElement | HTMLAnchorElement>;
  icon: string;
  /** Required accessible label (also used as title) */
  label: string;
  /** Small count bubble (bag items). Number or pre-localized string; hidden when 0/empty. Put the count in `label` too, for screen readers. */
  count?: number | string;
}

// An icon-only React Aria Button, or React Aria Link with `href`. `label` is its accessible name and tooltip;
// `active` sets aria-pressed and `count` shows a badge; `inverse` draws it light for a dark surface.
export function IconButton({
  icon,
  label,
  variant = 'ghost',
  size = 'md',
  active,
  inverse,
  count,
  className = '',
  type = 'button',
  href,
  target,
  rel,
  disabled,
  ref,
  ...rest
}: IconButtonProps) {
  // React Aria passes on only the attributes it knows, so the tooltip title is set here.
  const titledRef = useMergedRef(ref, element => {
    if (element) element.title = label;
  });
  const iconSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 20;
  const classes = iconButtonVariants({
    variant,
    size,
    active,
    inverse,
    tone: active ? 'active' : inverse ? 'inverse' : 'normal',
    edge: variant === 'secondary' ? (inverse ? 'inverse' : 'secondary') : 'normal',
    hover: inverse ? 'inverse' : variant === 'raised' ? 'raised' : 'normal',
    disabledLink: Boolean(href && disabled),
    className
  });
  // count may be a pre-localized string (Persian digits), so test for a value rather than count>0.
  const content = (
    <>
      <Icon name={icon} size={iconSize} />
      {count ? <span className="ag-iconbtn__count">{count}</span> : null}
    </>
  );
  if (href) {
    const {onClick, onClickCapture, ...linkProps} = rest;
    return (
      <Link
        {...linkProps}
        onClick={disabled ? undefined : onClick}
        onClickCapture={disabled ? undefined : onClickCapture}
        href={disabled ? undefined : href}
        isDisabled={disabled}
        target={target}
        rel={rel ?? (target === '_blank' ? 'noopener noreferrer' : undefined)}
        aria-label={label}
        ref={titledRef}
        className={classes}
      >
        {content}
      </Link>
    );
  }
  return (
    <AriaButton
      {...rest}
      type={type}
      isDisabled={disabled}
      aria-label={label}
      aria-pressed={active}
      ref={titledRef}
      className={classes}
    >
      {content}
    </AriaButton>
  );
}
