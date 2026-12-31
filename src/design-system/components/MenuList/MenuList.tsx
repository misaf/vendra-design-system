'use client';

import React from 'react';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface MenuListProps extends Omit<RootAttributes<HTMLElement>, 'title'> {
  /** The nav. */
  ref?: React.Ref<HTMLElement>;
  /** Optional eyebrow above the list; also used as aria-label when it's a string */
  title?: React.ReactNode;
  /** aria-label for the <nav> */
  label?: string;
  /** NavLinks */
  children: React.ReactNode;
  className?: string;
}

// A titled navigation list; each child (usually a NavLink) becomes a list item.
export function MenuList({title, label, children, className = '', ref, ...rest}: MenuListProps) {
  return (
    <nav
      {...rest}
      ref={ref}
      aria-label={label || (typeof title === 'string' ? title : undefined)}
      className={cx('ag-menu', className)}
    >
      {title && (
        <div className="ag-eyebrow ag-menu__title tw:component:block tw:component:mb-2">
          {title}
        </div>
      )}
      <ul className="ag-menu__list tw:component:list-none tw:component:m-0 tw:component:p-0 tw:component:flex tw:component:flex-col">
        {React.Children.map(children, c => (c ? <li>{c}</li> : null))}
      </ul>
    </nav>
  );
}
