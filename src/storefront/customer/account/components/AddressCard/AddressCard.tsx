'use client';

import React from 'react';
import {cardBase, cardVariants} from '../../../../../design-system/components/Card/card-styles.ts';
import {Badge} from '../../../../../design-system/components/Badge/Badge.tsx';
import {IconButton} from '../../../../../design-system/components/IconButton/IconButton.tsx';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {cx} from '../../../../../design-system/utils/cx.js';
import {useMessages} from '../../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

export interface AddressCardLabels {
  /** "Edit {name}" */ edit?: string;
  /** "Delete {name}" */ delete?: string;
  default?: string;
  makeDefault?: string;
}
export interface AddressCardProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** e.g. "Home" — also used in the IconButton names */
  label: string;
  line: React.ReactNode;
  recipient?: React.ReactNode;
  /** Rendered dir="ltr" */
  phone?: string;
  zone?: React.ReactNode;
  isDefault?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onMakeDefault?: () => void;
  labels?: AddressCardLabels;
  className?: string;
  style?: React.CSSProperties;
}

// Saved delivery address. Edit / delete IconButtons get specific names ("Edit Home", "Delete Home").
export function AddressCard({
  label,
  line,
  recipient,
  phone,
  zone,
  isDefault,
  onEdit,
  onDelete,
  onMakeDefault,
  labels,
  className = '',
  style,
  ref,
  ...rest
}: AddressCardProps) {
  const text = useMessages('AddressCard', messages, labels);
  const named = (template: string) => template.replace('{name}', label || '');
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        cardBase,
        cardVariants.default,
        'ag-addr tw:component:flex tw:component:flex-col tw:component:gap-2 tw:component:min-w-0 tw:component:font-body tw:component:p-4h',
        className
      )}
      style={style}
    >
      <div className="ag-addr__head tw:component:flex tw:component:justify-between tw:component:items-center tw:component:gap-2">
        <span className="ag-addr__label tw:component:font-display tw:component:font-medium tw:component:text-lg tw:component:leading-[1.2] tw:component:min-w-0 tw:component:wrap-anywhere">
          {label}
        </span>
        <div className="ag-addr__tools tw:component:flex tw:component:gap-[2px] tw:component:items-center tw:component:flex-none">
          {isDefault && <Badge tone="accent">{text.default}</Badge>}
          {onEdit && (
            <IconButton icon="pencil" size="sm" label={named(text.edit)} onClick={onEdit} />
          )}
          {onDelete && (
            <IconButton icon="trash-2" size="sm" label={named(text.delete)} onClick={onDelete} />
          )}
        </div>
      </div>
      <div className="ag-addr__line tw:component:text-secondary tw:component:text-base tw:component:wrap-anywhere">
        {line}
      </div>
      <div className="ag-addr__meta tw:component:text-sm tw:component:text-quiet tw:component:wrap-anywhere">
        {[
          recipient,
          phone && (
            <span key="p" dir="ltr">
              {phone}
            </span>
          ),
          zone
        ]
          .filter(Boolean)
          .map((part, i) => (
            <React.Fragment key={i}>
              {i > 0 && <span aria-hidden="true"> · </span>}
              {part}
            </React.Fragment>
          ))}
      </div>
      {!isDefault && onMakeDefault && (
        <div>
          <Button variant="ghost" size="sm" onClick={onMakeDefault} className="ag-addr__default">
            {text.makeDefault}
          </Button>
        </div>
      )}
    </div>
  );
}
