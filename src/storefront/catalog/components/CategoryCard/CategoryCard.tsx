'use client';

import React from 'react';
import {Button, Link} from '../../../../design-system/utils/card-interactions.ts';
import {Icon} from '../../../../design-system/components/Icon/Icon.tsx';
import {Picture} from '../../../../design-system/components/Picture/Picture.tsx';
import {cx} from '../../../../design-system/utils/cx.js';

import type {AriaWidgetAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {Photo} from '../../../../design-system/components/Picture/Picture.tsx';

export interface CategoryCardProps extends AriaWidgetAttributes<
  HTMLAnchorElement | HTMLButtonElement
> {
  /** The link, or the button without `href`. */
  ref?: React.Ref<HTMLAnchorElement | HTMLButtonElement>;
  /** Category name, already localized */
  label: string;
  /** Optional muted line, e.g. "12 designs" */
  count?: string;
  /** A URL or a photo object (see Picture) */
  image?: Photo;
  /** Defaults to the 2/3/4-column grid. Applied when the photo has candidates. */
  sizes?: string;
  /** The first photos a page shows: load at once, at high priority (Picture). Default lazy. */
  priority?: boolean;
  /** arch = signature rounded-top window; soft = 8px corners; circle = a small round photo with the name
   * centred under it (no arrow), for a quick row of categories */
  frame?: 'arch' | 'soft' | 'circle';
  /** CSS aspect-ratio for the photo; default 4/5 */
  aspect?: string;
  /** Renders <a href> instead of <button> */
  href?: string;
  onClick?: (e: React.MouseEvent) => void;
  className?: string;
}

// A category tile (photo, name, count) that is a link with `href` or a button with `onClick`.
// frame="circle" is the small round version for a quick row of categories.
export function CategoryCard({
  label,
  count,
  image,
  priority,
  sizes = '(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw',
  frame = 'arch',
  aspect,
  onClick,
  href,
  className = '',
  ref,
  ...rest
}: CategoryCardProps) {
  const inner = (
    <>
      <span
        className={cx(
          'ag-cat__media tw:component:relative tw:component:aspect-[4/5] tw:component:overflow-hidden tw:component:bg-[var(--surface-muted)] tw:component:block',
          'ag-product__media--' + frame
        )}
        style={aspect ? {aspectRatio: aspect} : undefined}
      >
        {image ? (
          <Picture image={image} sizes={sizes} alt="" priority={priority} />
        ) : (
          <span className="ag-product__ph"></span>
        )}
      </span>
      <span className="ag-cat__row tw:component:flex tw:component:items-center tw:component:justify-between tw:component:gap-2">
        <span className="ag-cat__label">{label}</span>
        {frame !== 'circle' && <Icon name="arrow-right" size={16} className="ag-cat__arrow" />}
      </span>
      {count && <span className="ag-cat__count">{count}</span>}
    </>
  );
  if (href)
    return (
      <Link
        {...rest}
        ref={ref as React.Ref<HTMLAnchorElement>}
        href={href}
        className={cx(
          'ag-cat tw:component:box-border tw:component:flex tw:component:flex-col tw:component:gap-3 tw:component:bg-transparent tw:component:border-0 tw:component:p-0 tw:component:text-start tw:component:cursor-pointer tw:component:font-body tw:component:text-body',
          'ag-cat--' + frame,
          className
        )}
        onClick={onClick}
      >
        {inner}
      </Link>
    );
  return (
    <Button
      {...rest}
      ref={ref as React.Ref<HTMLButtonElement>}
      className={cx(
        'ag-cat tw:component:box-border tw:component:flex tw:component:flex-col tw:component:gap-3 tw:component:bg-transparent tw:component:border-0 tw:component:p-0 tw:component:text-start tw:component:cursor-pointer tw:component:font-body tw:component:text-body',
        'ag-cat--' + frame,
        className
      )}
      onClick={onClick}
    >
      {inner}
    </Button>
  );
}
