'use client';

import React from 'react';
import {Icon} from '../../../../../design-system/components/Icon/Icon.tsx';
import {cx} from '../../../../../design-system/utils/cx.js';
import {useMessages} from '../../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

export interface OrderTimelineStep {
  label: React.ReactNode;
  /** Pre-localized, e.g. "09:12" / "۰۹:۱۲" */ time?: React.ReactNode;
}
export interface OrderTimelineProps extends Omit<RootAttributes<HTMLOListElement>, 'children'> {
  /** The ol. */
  ref?: React.Ref<HTMLOListElement>;
  steps: OrderTimelineStep[];
  /** Index of the current step */
  current?: number;
  /** done = every step complete · cancelled renders nothing (show an Alert instead) */
  status?: 'active' | 'done' | 'cancelled';
  /** aria-label for the <ol> */
  label?: string;
  /** Visually hidden suffix on completed steps. Default "done" · «انجام شد», by VendraProvider's language */
  doneLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}
/** <ol> with aria-current="step". Done: --text-body dot + check · current: --accent ring on --accent-soft · upcoming: --border-default / --text-muted. */

// Vertical order progress. Cancelled renders nothing — the screen shows an Alert instead.
export function OrderTimeline({
  steps = [],
  current = 0,
  status = 'active',
  label,
  doneLabel,
  className = '',
  style,
  ref,
  ...rest
}: OrderTimelineProps) {
  const text = useMessages('OrderTimeline', messages, {done: doneLabel});
  if (status === 'cancelled') return null;
  return (
    <ol
      {...rest}
      ref={ref}
      className={cx(
        'ag-otl tw:component:list-none tw:component:m-0 tw:component:p-0 tw:component:flex tw:component:flex-col tw:component:font-body',
        className
      )}
      style={style}
      aria-label={label ?? rest['aria-label']}
    >
      {steps.map((step, i) => {
        const done = status === 'done' || i < current;
        const isCurrent = status !== 'done' && i === current;
        const state = done ? 'done' : isCurrent ? 'current' : 'upcoming';
        return (
          <li
            key={i}
            className={cx(
              'ag-otl__step tw:component:grid tw:component:grid-cols-[32px_minmax(0,1fr)_auto] tw:component:gap-x-3 tw:component:items-start',
              `ag-otl__step--${state}`
            )}
            aria-current={isCurrent ? 'step' : undefined}
          >
            <span
              className="ag-otl__rail tw:component:flex tw:component:flex-col tw:component:items-center tw:component:self-stretch"
              aria-hidden="true"
            >
              <span className="ag-otl__dot">{done && <Icon name="check" size={14} />}</span>
              {i < steps.length - 1 && (
                <span className={cx('ag-otl__line', done && 'ag-otl__line--done')}></span>
              )}
            </span>
            <span className="ag-otl__label">
              {step.label}
              {done && <span className="ag-sr-only"> — {text.done}</span>}
            </span>
            {step.time && <span className="ag-otl__time">{step.time}</span>}
          </li>
        );
      })}
    </ol>
  );
}
