'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {IconButton} from '../IconButton/IconButton.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.ts';

export interface AnnouncementBarProps extends RootAttributes<HTMLDivElement> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  children: React.ReactNode;
  onClose?: () => void;
  closeLabel?: string;
  /** Accessible name for the region. Falls back to aria-label when omitted. */
  label?: string;
  className?: string;
}

// A dismissible strip above the header (role="region", named by `label`) for store-wide news.
export function AnnouncementBar({
  children,
  onClose,
  closeLabel,
  label,
  className = '',
  ref,
  ...rest
}: AnnouncementBarProps) {
  const text = useMessages('AnnouncementBar', messages, {close: closeLabel});
  return (
    <div
      {...rest}
      ref={ref}
      role="region"
      aria-label={label ?? rest['aria-label']}
      className={cx(
        'ag-announce tw:component:relative tw:component:flex tw:component:items-center tw:component:justify-center',
        className
      )}
    >
      <div className="ag-announce__text">{children}</div>
      {onClose && (
        <IconButton icon="x" label={text.close} className="ag-announce__close" onClick={onClose} />
      )}
    </div>
  );
}
