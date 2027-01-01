'use client';

import React from 'react';
import {Icon} from '../Icon/Icon.tsx';
import {IconButton} from '../IconButton/IconButton.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';
import type {RootAttributes} from '../../utils/root-attributes.js';

export interface AlertProps extends Omit<RootAttributes<HTMLDivElement>, 'title'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The status tones Badge and Toast share. */
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger';
  /** Lucide icon name; defaults per tone. Pass false to hide. */
  icon?: string | false;
  title?: React.ReactNode;
  /** The message */
  children?: React.ReactNode;
  /** Inline action slot, e.g. <Button size="sm" variant="secondary">Try again</Button> — stays on one line, wraps under the message when narrow */
  action?: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

const ALERT_ICONS = {
  neutral: 'info',
  info: 'info',
  warning: 'triangle-alert',
  danger: 'circle-alert',
  success: 'circle-check'
};

// An inline message. danger and warning interrupt screen readers (role="alert"); the others are
// announced politely (role="status"). `icon={false}` hides the icon.
export function Alert({
  tone = 'neutral',
  icon,
  title,
  children,
  action,
  onClose,
  closeLabel,
  className,
  ...rest
}: AlertProps) {
  const text = useMessages('Alert', messages, {close: closeLabel});
  const role = tone === 'danger' || tone === 'warning' ? 'alert' : 'status';
  return (
    <div
      {...rest}
      role={role}
      className={cx('ag-alert tw:component:flex', 'ag-alert--' + tone, className)}
    >
      {icon !== false && (
        <Icon
          name={icon || ALERT_ICONS[tone] || ALERT_ICONS.neutral}
          size={20}
          className="ag-alert__icon"
        />
      )}
      <div className="ag-alert__body tw:component:flex">
        <div className="ag-alert__msg">
          {title && <div className="ag-alert__title">{title}</div>}
          {children && <div className="ag-alert__text">{children}</div>}
        </div>
        {action && <div className="ag-alert__action">{action}</div>}
      </div>
      {onClose && (
        <IconButton icon="x" label={text.close} className="ag-alert__close" onClick={onClose} />
      )}
    </div>
  );
}
