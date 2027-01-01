'use client';

import React from 'react';
import {Alert} from '../Alert/Alert.tsx';
import {cx} from '../../utils/cx.js';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import {useMergedRef} from '../../utils/refs.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface ErrorSummaryError {
  /** What to fix, as the field's own error says it (it may name the field: "Card for Rosa: …") */
  text: React.ReactNode;
  /** The id of the field (or of a group or map holding it); the link goes there and focuses it */
  target: string;
}
export interface ErrorSummaryProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'title' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** In form order. Nothing renders without any */
  errors: ErrorSummaryError[];
  /** Default: the built-in "Check {count} details to continue." in the page's language */
  title?: React.ReactNode;
  /** Its id, to focus it after a failed submit (it has tabIndex -1) */
  id?: string;
  /** Focus it when errors first appear. Default false: the app decides (one error may go straight to its field) */
  autoFocus?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

const FOCUSABLE = 'input, select, textarea, button, [tabindex]:not([tabindex="-1"]), a[href]';

// Moves to a field from its link: scrolls it to the middle (its label stays in view) and focuses it,
// or the first control inside it when the target is a group or a map.
function goTo(event: React.MouseEvent<HTMLAnchorElement>, target: string) {
  const element = document.getElementById(target);
  if (!element) return;
  event.preventDefault();
  const control =
    element.matches(FOCUSABLE) || element.tabIndex >= 0 || element.hasAttribute('tabindex')
      ? element
      : element.querySelector<HTMLElement>(FOCUSABLE) || element;
  element.scrollIntoView({block: 'center'});
  control.focus({preventScroll: true});
}

// After a failed submit: what to fix, in form order, each a link to its field. The app focuses it
// (it has tabIndex -1), or sets autoFocus; with a single error an app may focus that field instead.
// Renders nothing without errors.
export function ErrorSummary({
  errors = [],
  title,
  id,
  autoFocus = false,
  className,
  ref,
  ...rest
}: ErrorSummaryProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const text = useMessages('ErrorSummary', messages, {}, locale);
  const own = React.useRef<HTMLDivElement>(null);
  const rootRef = useMergedRef(own, localeRef, ref);
  const count = errors.length;
  const hasErrors = count > 0;
  React.useEffect(() => {
    if (autoFocus && hasErrors && own.current) own.current.focus();
  }, [autoFocus, hasErrors]);
  if (!count) return null;
  const heading =
    title ||
    (count === 1 ? text.one : text.other).replace(
      '{count}',
      new Intl.NumberFormat(locale).format(count)
    );
  return (
    <div
      {...rest}
      ref={rootRef}
      id={id}
      tabIndex={-1}
      className={cx('ag-error-summary', className)}
    >
      <Alert tone="danger" title={heading}>
        <ul className="ag-error-summary__list tw:component:flex tw:component:flex-col">
          {errors.map((error, index) => (
            <li key={index}>
              <a href={'#' + error.target} onClick={event => goTo(event, error.target)}>
                {error.text}
              </a>
            </li>
          ))}
        </ul>
      </Alert>
    </div>
  );
}
