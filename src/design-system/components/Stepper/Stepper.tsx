'use client';

import React from 'react';
import {Button} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {cx} from '../../utils/cx.js';

import type {RootAttributes} from '../../utils/root-attributes.js';

export interface StepperStep {
  label: React.ReactNode;
  /** Pre-localized number, e.g. "۲" */ number?: string;
}
export interface StepperProps extends Omit<RootAttributes<HTMLElement>, 'children'> {
  /** The outer element (the ol, or its wrapper when compact). */
  ref?: React.Ref<HTMLElement>;
  steps: StepperStep[];
  /** Index of the current step */
  current: number;
  /** Only completed steps are clickable */
  onStepClick?: (index: number) => void;
  /** e.g. n => n.toLocaleString('fa-IR') */
  formatNumber?: (n: number) => string;
  /** Screen-reader suffix for done steps, e.g. "(completed)" */
  doneLabel?: string;
  /** aria-label for the list */
  label?: string;
  /** Phones: show only the numbered circles (labels become screen-reader-only) plus a caption row underneath */
  compact?: boolean;
  /** Caption for compact mode. Receives the current step number and total already run through formatNumber, plus the current label.
   *  Default: (n,total,label) => `Step ${n} of ${total} · ${label}`. Persian: (n,t,l) => `مرحله ${n} از ${t} · ${l}` */
  captionFormat?: (currentNumber: string, total: string, label: React.ReactNode) => React.ReactNode;
  className?: string;
}

const defaultCaption = (number: string, total: string, label: React.ReactNode) =>
  'Step ' + number + ' of ' + total + ' · ' + label;

// Checkout progress as an ordered list; done steps can be revisited with `onStepClick`.
// `compact` (phones) shows only the dots plus a "Step 2 of 3 · Label" caption.
export function Stepper({
  steps = [],
  current = 0,
  onStepClick,
  formatNumber = number => String(number),
  doneLabel,
  label,
  compact = false,
  captionFormat = defaultCaption,
  className = '',
  ref,
  ...rest
}: StepperProps) {
  const list = (
    <ol
      {...(compact ? undefined : rest)}
      ref={compact ? undefined : (ref as React.Ref<HTMLOListElement>)}
      aria-label={label}
      className={cx(
        'ag-steps tw:component:flex',
        compact && 'ag-steps--compact',
        !compact && className
      )}
    >
      {steps.map((step, i) => {
        const state = i < current ? 'done' : i === current ? 'current' : 'upcoming';
        const content = (
          <>
            <span className="ag-steps__dot" aria-hidden={compact || undefined}>
              {state === 'done' ? (
                <Icon name="check" size={14} />
              ) : (
                (step.number ?? formatNumber(i + 1))
              )}
            </span>
            <span className={compact ? 'ag-sr-only' : 'ag-steps__label'}>
              {step.label}
              {state === 'done' && doneLabel && <span className="ag-sr-only"> {doneLabel}</span>}
            </span>
          </>
        );
        return (
          <li
            key={i}
            className={cx('ag-steps__item', 'ag-steps__item--' + state)}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            {state === 'done' && onStepClick ? (
              <Button className="ag-steps__btn" onPress={() => onStepClick(i)}>
                {content}
              </Button>
            ) : (
              <span className="ag-steps__btn">{content}</span>
            )}
          </li>
        );
      })}
    </ol>
  );
  if (!compact) return list;
  const currentIndex = Math.min(Math.max(current, 0), steps.length - 1);
  const currentStep = steps[currentIndex];
  return (
    <div
      {...rest}
      ref={ref as React.Ref<HTMLDivElement>}
      className={cx('ag-steps-wrap', className)}
    >
      {list}
      {currentStep && (
        <p className="ag-steps__caption" aria-hidden="true">
          {captionFormat(
            currentStep.number ?? formatNumber(currentIndex + 1),
            formatNumber(steps.length),
            currentStep.label
          )}
        </p>
      )}
    </div>
  );
}
