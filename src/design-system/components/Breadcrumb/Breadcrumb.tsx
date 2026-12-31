'use client';

import React from 'react';
import {Breadcrumb as AriaBreadcrumb, Breadcrumbs, Link} from 'react-aria-components';
import {Icon} from '../Icon/Icon.jsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface BreadcrumbItem {
  label: React.ReactNode;
  /** The page's URL; the last item (the current page) is not a link */
  href?: string;
  /** In-place navigation (call preventDefault to stop the link) */
  onClick?: (event: React.MouseEvent<HTMLAnchorElement>) => void;
}
export interface BreadcrumbProps extends Omit<RootAttributes<HTMLElement>, 'children'> {
  /** The nav. */
  ref?: React.Ref<HTMLElement>;
  /** From the top of the site to the current page, which comes last */
  items: BreadcrumbItem[];
  /** The nav's accessible name. Default: "Breadcrumb" in the current language */
  label?: string;
  className?: string;
  style?: React.CSSProperties;
}

// Where a page sits in the site, on React Aria's Breadcrumbs: a labelled nav around an ordered list
// of links. Items are {label, href, onClick}; the last one is the current page (aria-current="page",
// not a link). The chevrons between them are decorative and mirror in RTL. In-site links go through
// VendraProvider's navigate.
export function Breadcrumb({items = [], label, className, ...rest}: BreadcrumbProps) {
  const text = useMessages('Breadcrumb', messages, {label});
  return (
    <nav {...rest} aria-label={text.label} className={cx('ag-crumbs', className)}>
      <Breadcrumbs className="ag-crumbs__list tw:component:p-0">
        {items.map((item, index) => {
          const hasNext = index < items.length - 1;
          // Native anchors need capture to cancel keyboard navigation; callback-only
          // items use React Aria's synthetic click and retain the legacy event contract.
          return (
            <AriaBreadcrumb key={index} className="ag-crumbs__item">
              <Link
                href={item.href}
                onClickCapture={item.href && hasNext ? item.onClick : undefined}
                onClick={
                  item.href
                    ? undefined
                    : (item.onClick as React.ComponentProps<typeof Link>['onClick'])
                }
                className="ag-crumbs__link"
              >
                {item.label}
              </Link>
              {hasNext && <Icon name="chevron-right" size={14} className="ag-crumbs__sep" />}
            </AriaBreadcrumb>
          );
        })}
      </Breadcrumbs>
    </nav>
  );
}
