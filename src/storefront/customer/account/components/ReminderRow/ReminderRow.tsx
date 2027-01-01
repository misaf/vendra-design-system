'use client';

import React from 'react';
import {Icon} from '../../../../../design-system/components/Icon/Icon.tsx';
import {Badge} from '../../../../../design-system/components/Badge/Badge.tsx';
import {IconButton} from '../../../../../design-system/components/IconButton/IconButton.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {Switch} from '../../../../../design-system/components/Switch/Switch.tsx';
import {cx} from '../../../../../design-system/utils/cx.js';
import {useMessages} from '../../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

export interface ReminderRowLabels {
  paused?: string;
  sendFlowers?: string;
  /** Switch aria-label, "Reminder for {name}" */ reminderFor?: string;
  edit?: string;
  delete?: string;
}
export interface ReminderRowProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'children' | 'onToggle'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  name: string;
  /** Pre-localized day number (Persian digits for fa) */
  day: React.ReactNode;
  /** Month name in the reminder's calendar */
  month: React.ReactNode;
  occasion: React.ReactNode;
  /** Lucide icon for the occasion */
  occasionIcon?: string;
  /** e.g. "3 days before" */
  before?: React.ReactNode;
  channel?: 'sms' | 'wa';
  /** The same day in the other calendar, shown in brackets */
  altDate?: React.ReactNode;
  /** Badge text, e.g. "in 3 days" */
  when?: React.ReactNode;
  /** ≤ 7 days away: accent badge + "Send flowers" link */
  soon?: boolean;
  /** Off = paused: tile dimmed to 60% and a Paused badge */
  on?: boolean;
  onToggle?: (on: boolean) => void;
  onEdit?: () => void;
  onDelete?: () => void;
  /** "Send flowers" is an <a href> */
  sendHref?: string;
  sendOnClick?: (e: React.MouseEvent) => void;
  labels?: ReminderRowLabels;
  className?: string;
  style?: React.CSSProperties;
}

// One occasion reminder: arched date tile · name + meta · controls (drop below on narrow widths via container query).
export function ReminderRow({
  name,
  day,
  month,
  occasion,
  occasionIcon = 'calendar-heart',
  before,
  channel = 'sms',
  altDate,
  when,
  soon,
  on = true,
  onToggle,
  onEdit,
  onDelete,
  sendHref,
  sendOnClick,
  labels,
  className = '',
  style,
  ref,
  ...rest
}: ReminderRowProps) {
  const text = useMessages('ReminderRow', messages, labels);
  const named = (template: string) =>
    template.replace('{name}', typeof name === 'string' ? name : '');
  return (
    <div
      {...rest}
      ref={ref}
      className={cx('ag-remwrap tw:component:[container-type:inline-size]', className)}
      style={style}
    >
      <div
        className={cx(
          'ag-rem tw:component:flex tw:component:flex-wrap tw:component:items-center tw:component:gap-y-3 tw:component:gap-x-4h tw:component:p-4h tw:component:border-hair tw:component:border-solid tw:component:border-subtle tw:component:rounded-md tw:component:bg-card tw:component:font-body',
          soon && on && 'ag-rem--soon'
        )}
      >
        <div
          className={cx(
            'ag-rem__tile tw:component:box-border tw:component:w-[64px] tw:component:aspect-[5/6] tw:component:flex-none tw:component:rounded-[var(--radius-arch)] tw:component:bg-sunken tw:component:text-secondary tw:component:flex tw:component:flex-col tw:component:items-center tw:component:justify-center tw:component:pt-[6px]',
            !on && 'ag-rem__tile--paused'
          )}
          aria-hidden="true"
        >
          <span className="ag-rem__day tw:component:font-display tw:component:font-medium tw:component:text-xl tw:component:leading-none">
            {day}
          </span>
          <span className="ag-rem__month tw:component:text-2xs tw:component:mt-[2px] tw:component:max-w-[60px] tw:component:text-center tw:component:truncate">
            {month}
          </span>
        </div>
        <div className="ag-rem__body tw:component:flex-[1_1_200px] tw:component:min-w-0">
          <div className="ag-rem__head tw:component:flex tw:component:gap-2 tw:component:items-center tw:component:flex-wrap">
            <span className="ag-rem__name tw:component:font-display tw:component:font-medium tw:component:text-xl tw:component:leading-[1.2] tw:component:wrap-anywhere">
              {name}
            </span>
            {on ? (
              when && <Badge tone={soon ? 'accent' : 'neutral'}>{when}</Badge>
            ) : (
              <Badge tone="neutral">{text.paused}</Badge>
            )}
          </div>
          <div className="ag-rem__meta tw:component:flex tw:component:gap-y-1 tw:component:gap-x-3 tw:component:flex-wrap tw:component:mt-1 tw:component:text-sm tw:component:text-quiet">
            <span className="ag-rem__bit tw:component:inline-flex tw:component:gap-1 tw:component:items-center">
              <Icon name={occasionIcon} size={14} />
              {occasion}
            </span>
            <span className="ag-rem__bit tw:component:inline-flex tw:component:gap-1 tw:component:items-center">
              {day} {month}
              {altDate && <span> ({altDate})</span>}
            </span>
            {before && (
              <span className="ag-rem__bit tw:component:inline-flex tw:component:gap-1 tw:component:items-center">
                <Icon name={channel === 'wa' ? 'message-circle' : 'message-square'} size={14} />
                {before}
              </span>
            )}
          </div>
        </div>
        <div className="ag-rem__controls tw:component:flex tw:component:gap-2 tw:component:items-center tw:component:flex-none tw:component:ms-auto">
          {soon && on && (sendHref || sendOnClick) && (
            <Button size="sm" variant="secondary" href={sendHref} onClick={sendOnClick}>
              {text.sendFlowers}
            </Button>
          )}
          <Switch
            checked={on}
            onChange={checked => onToggle && onToggle(checked)}
            aria-label={named(text.reminderFor)}
          />
          {onEdit && (
            <IconButton icon="pencil" size="sm" label={named(text.edit)} onClick={onEdit} />
          )}
          {onDelete && (
            <IconButton icon="trash-2" size="sm" label={named(text.delete)} onClick={onDelete} />
          )}
        </div>
      </div>
    </div>
  );
}
