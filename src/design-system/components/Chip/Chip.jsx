'use client';

import React from 'react';
import {Button as AriaButton, ToggleButton} from 'react-aria-components';
import {cx} from '../../utils/cx.js';

// A filter chip: React Aria's ToggleButton (aria-pressed) that fills with ink when `selected`. It
// takes onClick and the usual button props. The filters that are on, removable, are FilterBar.
export function Chip({selected, disabled, className = '', children, ...rest}) {
  return (
    <ToggleButton
      {...rest}
      isSelected={!!selected}
      isDisabled={disabled}
      className={cx('ag-chip', selected && 'ag-chip--selected', className)}
    >
      {children}
    </ToggleButton>
  );
}

// A filled action chip shares Chip's presentation and React Aria press handling.
export function ActionChip({className, ...props}) {
  return <AriaButton {...props} className={cx('ag-chip ag-chip--selected', className)} />;
}
