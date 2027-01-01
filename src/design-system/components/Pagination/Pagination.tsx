'use client';

import React from 'react';
import {Button, Link} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';
import {format} from '../../utils/format.js';
import {useLocaleConfig, usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface PaginationProps extends Omit<
  RootAttributes<HTMLElement>,
  'onChange' | 'children'
> {
  /** The nav. */
  ref?: React.Ref<HTMLElement>;
  /** The current page, from 1 */
  page: number;
  /** Pages in the whole list (from the API's total and itemsPerPage). Renders nothing below 2 */
  pageCount: number;
  /** Each page's URL: pages render as real links */
  href?: (page: number) => string;
  /** Change the page in place (with `href`, the link's navigation is prevented) */
  onChange?: (page: number) => void;
  /** Pages shown either side of the current one. Default 1 */
  siblings?: number;
  /** The nav's accessible name. Default: "Pages" in the current language */
  label?: string;
  /** Default: "Previous page" in the current language */
  previousLabel?: string;
  /** Default: "Next page" in the current language */
  nextLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

// The pages to show: the first, the last, and `siblings` either side of the current one, with null
// for each gap. A gap of one page shows that page instead.
export function paginationRange(page: number, pageCount: number, siblings = 1): (number | null)[] {
  const shown = new Set([1, pageCount]);
  for (let number = page - siblings; number <= page + siblings; number++)
    if (number >= 1 && number <= pageCount) shown.add(number);
  const numbers = [...shown].sort((a, b) => a - b);
  const range: (number | null)[] = [];
  numbers.forEach((number, index) => {
    const previous = numbers[index - 1];
    if (previous && number - previous === 2) range.push(previous + 1);
    else if (previous && number - previous > 2) range.push(null);
    range.push(number);
  });
  return range;
}

// Numbered pages for a list split across pages: previous, the page numbers (with gaps), next. The
// current page is marked aria-current="page". With `href(page)` every page is a real link (it works
// without JavaScript and lets crawlers reach every page); onChange(page) alone makes them buttons
// that change the page in place. Numbers follow the page's language (Persian digits under fa).
export function Pagination({
  page,
  pageCount,
  href,
  onChange,
  siblings = 1,
  label,
  previousLabel,
  nextLabel,
  className,
  style,
  ref,
  ...rest
}: PaginationProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages(
    'Pagination',
    messages,
    {label, previous: previousLabel, next: nextLabel},
    locale
  );
  const language = useLocaleConfig(locale).code;
  if (!(pageCount > 1)) return null;
  const current = Math.min(Math.max(1, page), pageCount);
  const control = (
    target: number,
    content: React.ReactNode,
    props: {className: string; 'aria-label': string; 'aria-current'?: 'page'}
  ) => {
    const disabled = target < 1 || target > pageCount;
    const onPress = () => !disabled && onChange?.(target);
    return href ? (
      <Link
        {...props}
        href={disabled ? undefined : href(target)}
        isDisabled={disabled}
        // Capture the native activation before React Aria synthesizes a click at key-up.
        onClickCapture={event => {
          if (onChange && !disabled) {
            event.preventDefault();
            onPress();
          }
        }}
      >
        {content}
      </Link>
    ) : (
      <Button {...props} isDisabled={disabled} onPress={onPress}>
        {content}
      </Button>
    );
  };
  return (
    <nav
      {...rest}
      ref={rootRef}
      aria-label={text.label}
      className={cx('ag-pages', className)}
      style={style}
    >
      <ul className="ag-pages__list tw:component:flex">
        <li>
          {control(current - 1, <Icon name="chevron-left" size={18} />, {
            className: 'ag-pages__step',
            'aria-label': text.previous
          })}
        </li>
        {paginationRange(current, pageCount, siblings).map((number, index) => (
          <li key={number == null ? 'gap' + index : number}>
            {number == null ? (
              <span className="ag-pages__gap" aria-hidden="true">
                …
              </span>
            ) : (
              control(number, format.number(number, language), {
                className: cx('ag-pages__page', number === current && 'ag-pages__page--current'),
                'aria-label': text.page.replace('{page}', format.number(number, language)),
                'aria-current': number === current ? 'page' : undefined
              })
            )}
          </li>
        ))}
        <li>
          {control(current + 1, <Icon name="chevron-right" size={18} />, {
            className: 'ag-pages__step',
            'aria-label': text.next
          })}
        </li>
      </ul>
    </nav>
  );
}
