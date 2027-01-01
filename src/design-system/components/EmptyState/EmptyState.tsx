'use client';

import React from 'react';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface EmptyStateProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'title' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Lucide icon name, or any node (e.g. a spinner or "404") */
  icon?: string | React.ReactNode;
  /** Icon disc colour: neutral (sunken), accent (soft peony) or danger. */
  tone?: 'neutral' | 'accent' | 'danger';
  /** Small label above the title */
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  /** Italic serif second beat on its own line, e.g. "running late." (upright in Persian) */
  titleAccent?: React.ReactNode;
  body?: React.ReactNode;
  /** Buttons */
  actions?: React.ReactNode;
  headingLevel?: 1 | 2 | 3 | 4;
  className?: string;
  style?: React.CSSProperties;
}

// An empty or finished state: icon disc, eyebrow, title (with an italic `titleAccent` line), body
// and actions. `icon` is a Lucide name or any node.
export function EmptyState({
  icon,
  tone = 'neutral',
  eyebrow,
  title,
  titleAccent,
  body,
  actions,
  headingLevel = 2,
  className,
  ...rest
}: EmptyStateProps) {
  const Heading = `h${headingLevel}` as const;
  return (
    <div {...rest} className={cx('ag-empty tw:component:flex tw:component:flex-col', className)}>
      {icon && (
        <span className={cx('ag-empty__icon', 'ag-empty__icon--' + tone)}>
          {typeof icon === 'string' ? <Icon name={icon} size={28} /> : icon}
        </span>
      )}
      {eyebrow && <div className="ag-eyebrow ag-empty__eyebrow">{eyebrow}</div>}
      <Heading className="ag-empty__title">
        {title}
        {titleAccent && (
          <>
            <br />
            <em>{titleAccent}</em>
          </>
        )}
      </Heading>
      {body && <div className="ag-empty__body">{body}</div>}
      {actions && <div className="ag-empty__actions tw:component:flex">{actions}</div>}
    </div>
  );
}
