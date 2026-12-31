'use client';

import React from 'react';
import {Button, Link} from 'react-aria-components';
import {Icon} from '../Icon/Icon.jsx';
import {navLinkClasses, type NavLinkVariant} from './nav-link-styles.ts';
import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';

export interface NavLinkProps extends AriaWidgetAttributes<HTMLAnchorElement | HTMLButtonElement> {
  /** The link, or the button without `href`. */
  ref?: React.Ref<HTMLAnchorElement | HTMLButtonElement>;
  /** Renders <a> when set, otherwise <button> */
  href?: string;
  current?: boolean;
  /** header = pill link; footer = small inline link (inherits colour); menu = large serif row with divider */
  variant?: NavLinkVariant;
  onClick?: (e: React.MouseEvent) => void;
  children: React.ReactNode;
  className?: string;
}

// A navigation link (React Aria Link; a React Aria Button without `href`) in header, footer or menu
// style; `current` marks it aria-current="page". The menu style adds a chevron. In-site links go
// through VendraProvider's navigate.
export function NavLink({
  href,
  current,
  variant = 'header',
  onClick,
  children,
  className = '',
  ref,
  ...rest
}: NavLinkProps) {
  const Element = href ? Link : Button;
  return (
    <Element
      {...rest}
      // The public ref accepts either native element; the href selects the concrete tag.
      ref={ref as React.Ref<HTMLAnchorElement> & React.Ref<HTMLButtonElement>}
      href={href}
      onClick={onClick}
      aria-current={current ? 'page' : undefined}
      className={navLinkClasses(variant, current, className)}
    >
      <span>{children}</span>
      {variant === 'menu' && (
        <Icon name="chevron-right" size={18} className="ag-nav__chev tw:component:text-quiet" />
      )}
    </Element>
  );
}
