'use client';

import React from 'react';
import {Button, Link} from '../../../../../design-system/utils/card-interactions.ts';
import {Icon} from '../../../../../design-system/components/Icon/Icon.tsx';
import {Picture} from '../../../../../design-system/components/Picture/Picture.tsx';
import {cx} from '../../../../../design-system/utils/cx.js';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

import type {Photo} from '../../../../../design-system/components/Picture/Picture.tsx';

export interface BlogCardProps extends Omit<RootAttributes<HTMLElement>, 'children'> {
  /** The article. */
  ref?: React.Ref<HTMLElement>;
  /** A URL or a photo object (see Picture) */
  image?: Photo;
  /** Default '(max-width: 767px) 100vw, 400px' (wide: 55vw). Applied when the photo has candidates. */
  sizes?: string;
  /** Pre-formatted, localized date */
  date?: string;
  /** Free-form meta row (e.g. category · date · read time), shown under the image */
  meta?: React.ReactNode;
  title: string;
  excerpt?: string;
  onClick?: () => void;
  /** Renders the title as a link instead of a button */
  href?: string;
  frame?: 'arch' | 'soft';
  /** CSS aspect-ratio for the image; default 4/5 */
  aspect?: string;
  headingLevel?: 2 | 3 | 4;
  /** stack = image above text; wide = image beside text on ≥768px (lead story) */
  layout?: 'stack' | 'wide';
  /** Visual 'Read the story →' line (the whole card is already the link) */
  cta?: React.ReactNode;
  /** Above-the-fold image: loads eagerly with high fetch priority */
  priority?: boolean;
  className?: string;
}

// A journal post: image, date, title link and excerpt. `layout="wide"` puts the image beside
// the text; the title is the only link (a React Aria Link, or a Button without `href`).
export function BlogCard({
  image,
  sizes,
  date,
  meta,
  title,
  excerpt,
  cta,
  onClick,
  href,
  frame = 'arch',
  aspect,
  layout = 'stack',
  headingLevel = 3,
  priority,
  className = '',
  ref,
  ...rest
}: BlogCardProps) {
  const Heading = `h${headingLevel}` as const;
  const TitleLink = href ? Link : Button;
  const wide = layout === 'wide';
  const imageSizes =
    sizes || (wide ? '(max-width: 767px) 100vw, 55vw' : '(max-width: 767px) 100vw, 400px');
  const content = (
    <>
      <div
        className={cx(
          'ag-blog__media tw:component:relative tw:component:aspect-[4/5] tw:component:overflow-hidden tw:component:bg-[var(--surface-muted)]',
          'ag-product__media--' + frame
        )}
        style={aspect ? {aspectRatio: aspect} : undefined}
      >
        {image ? (
          <Picture image={image} sizes={imageSizes} alt="" priority={priority} />
        ) : (
          <span className="ag-product__ph"></span>
        )}
      </div>
      <div className="ag-blog__body tw:component:flex tw:component:flex-col tw:component:gap-2 tw:component:min-w-0">
        {date && <span className="ag-eyebrow ag-blog__date">{date}</span>}
        {meta && (
          <div className="ag-blog__meta tw:component:flex tw:component:flex-wrap">{meta}</div>
        )}
        <Heading className="ag-blog__title">
          <TitleLink href={href} className="ag-blog__link" onClick={onClick}>
            {title}
          </TitleLink>
        </Heading>
        {excerpt && <p className="ag-blog__excerpt">{excerpt}</p>}
        {cta && (
          <span
            className="ag-blog__cta tw:component:inline-flex tw:component:items-center tw:component:gap-2"
            aria-hidden="true"
          >
            {cta}
            <Icon name="arrow-right" size={16} />
          </span>
        )}
      </div>
    </>
  );
  // The wide card is its own container, so its layout follows its width; the grid sits inside.
  return (
    <article
      {...rest}
      ref={ref}
      className={cx(
        'ag-blog tw:component:relative tw:component:flex tw:component:flex-col tw:component:gap-3 tw:component:font-body tw:component:text-body',
        wide && 'ag-blog--wide',
        className
      )}
    >
      {wide ? (
        <div className="ag-blog__layout tw:component:grid tw:component:items-center">{content}</div>
      ) : (
        content
      )}
    </article>
  );
}
