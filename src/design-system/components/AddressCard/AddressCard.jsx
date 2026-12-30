'use client';

import React from 'react';
import {cardBase, cardVariants} from '../Card/card-styles.ts';
import {Badge} from '../Badge/Badge.tsx';
import {IconButton} from '../IconButton/IconButton.tsx';
import {Button} from '../Button/Button.tsx';
import {cx} from '../../utils/cx.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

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
}) {
  const text = useMessages('AddressCard', messages, labels);
  const named = template => template.replace('{name}', label || '');
  return (
    <div
      {...rest}
      ref={ref}
      className={cx(cardBase, cardVariants.default, 'ag-addr', className)}
      style={style}
    >
      <div className="ag-addr__head">
        <span className="ag-addr__label">{label}</span>
        <div className="ag-addr__tools">
          {isDefault && <Badge tone="accent">{text.default}</Badge>}
          {onEdit && (
            <IconButton icon="pencil" size="sm" label={named(text.edit)} onClick={onEdit} />
          )}
          {onDelete && (
            <IconButton icon="trash-2" size="sm" label={named(text.delete)} onClick={onDelete} />
          )}
        </div>
      </div>
      <div className="ag-addr__line">{line}</div>
      <div className="ag-addr__meta">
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
