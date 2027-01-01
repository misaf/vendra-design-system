'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {tv} from 'tailwind-variants/lite';
import {Button, Link} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';

export interface BottomTabItem {
  id: string;
  icon: string;
  label: React.ReactNode;
  /** Number or pre-localized string; hidden when 0/empty */ count?: number | string;
  current?: boolean;
  onClick?: (e: React.MouseEvent) => void;
  /** Renders <a href> (keeps aria-current) */ href?: string;
  target?: string;
  /** Defaults to "noopener noreferrer" for target="_blank" */ rel?: string;
}
export interface BottomTabBarProps extends Omit<RootAttributes<HTMLElement>, 'children'> {
  /** The nav. */
  ref?: React.Ref<HTMLElement>;
  items: BottomTabItem[];
  /** aria-label for the nav */ label?: string;
  className?: string;
}

const itemClasses = tv({
  base: 'ag-tabbar__item tw:component:flex tw:component:flex-col tw:component:items-center tw:component:justify-center',
  variants: {current: {true: 'ag-tabbar__item--current'}}
});

// The phone tab bar. Items with `href` are React Aria links (aria-current="page" when current); the rest
// are React Aria buttons. `count` shows a badge on the icon.
export function BottomTabBar({items = [], label, className = '', ref, ...rest}: BottomTabBarProps) {
  return (
    <nav
      {...rest}
      ref={ref}
      aria-label={label ?? rest['aria-label']}
      className={cx('ag-tabbar', className)}
    >
      <ul className="ag-tabbar__list tw:component:grid">
        {items.map(item => {
          const classes = itemClasses({current: item.current});
          const current = item.current ? 'page' : undefined;
          const content = (
            <>
              <span className="ag-tabbar__icon tw:component:relative tw:component:inline-flex">
                <Icon name={item.icon} size={22} />
                {item.count ? <span className="ag-tabbar__count">{item.count}</span> : null}
              </span>
              <span className="ag-tabbar__label">{item.label}</span>
            </>
          );
          return (
            <li key={item.id}>
              {item.href ? (
                <Link
                  href={item.href}
                  target={item.target}
                  rel={item.rel ?? (item.target === '_blank' ? 'noopener noreferrer' : undefined)}
                  className={classes}
                  aria-current={current}
                  onClick={item.onClick}
                >
                  {content}
                </Link>
              ) : (
                <Button className={classes} aria-current={current} onClick={item.onClick}>
                  {content}
                </Button>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
