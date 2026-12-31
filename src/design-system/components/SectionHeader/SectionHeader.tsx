'use client';

import React from 'react';
import {IconButton} from '../IconButton/IconButton.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface SectionHeaderProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'title' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  title: React.ReactNode;
  /** Italic serif word after the title (upright in Persian) */
  accent?: React.ReactNode;
  eyebrow?: React.ReactNode;
  level?: 'h1' | 'h2' | 'h3';
  /** Slot at the end of the row, e.g. <Button variant="ghost" size="sm" iconEnd="arrow-right">See all</Button> */
  action?: React.ReactNode;
  /** Setting either shows secondary (outlined) chevron IconButtons (mirrored in RTL) */
  onPrev?: () => void;
  onNext?: () => void;
  /** false disables that arrow — wire to Carousel's onScrollStateChange */
  canPrev?: boolean;
  canNext?: boolean;
  prevLabel?: string;
  nextLabel?: string;
  /** id on the heading, for aria-labelledby */
  id?: string;
  className?: string;
  style?: React.CSSProperties;
}

// A section title with an optional italic `accent`, eyebrow and action, plus prev/next arrows
// when `onPrev`/`onNext` are given (pair them with a Carousel's ref).
export function SectionHeader({
  title,
  accent,
  eyebrow,
  level,
  action,
  onPrev,
  onNext,
  canPrev = true,
  canNext = true,
  prevLabel,
  nextLabel,
  id,
  className,
  ...rest
}: SectionHeaderProps) {
  const text = useMessages('SectionHeader', messages, {previous: prevLabel, next: nextLabel});
  const Heading = level === 'h1' || level === 'h3' ? level : 'h2';
  const hasArrows = onPrev || onNext;
  return (
    <div
      {...rest}
      className={cx(
        'ag-sechead tw:component:flex tw:component:gap-4',
        'ag-sechead--' + Heading,
        className
      )}
    >
      <div className="ag-sechead__text">
        {eyebrow && <div className="ag-eyebrow ag-sechead__eyebrow">{eyebrow}</div>}
        <Heading id={id} className="ag-sechead__title">
          {title}
          {accent && (
            <>
              {' '}
              <em>{accent}</em>
            </>
          )}
        </Heading>
      </div>
      {(action || hasArrows) && (
        <div className="ag-sechead__actions">
          {action}
          {hasArrows && (
            <div className="ag-sechead__arrows tw:component:flex">
              <IconButton
                icon="chevron-left"
                label={text.previous}
                variant="secondary"
                onClick={onPrev}
                disabled={!onPrev || !canPrev}
              />
              <IconButton
                icon="chevron-right"
                label={text.next}
                variant="secondary"
                onClick={onNext}
                disabled={!onNext || !canNext}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
