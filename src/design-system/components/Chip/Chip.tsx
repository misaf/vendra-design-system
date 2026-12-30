'use client';

import React from 'react';
import {
  Button as AriaButton,
  ToggleButton,
  type ButtonProps as AriaButtonProps,
  type ToggleButtonProps as AriaToggleButtonProps
} from 'react-aria-components';
import type {ButtonDOMProps} from '../Button/Button.tsx';
import {chipClasses} from './chip-styles.ts';

export interface ChipProps extends ButtonDOMProps {
  /** The button. */
  ref?: React.Ref<HTMLButtonElement>;
  /** Filled ink when selected. */
  selected?: boolean;
  children?: React.ReactNode;
}

// A filter chip: React Aria's ToggleButton (aria-pressed) that fills with ink when `selected`. It
// takes onClick and the usual button props. The filters that are on, removable, are FilterBar.
export function Chip({selected, disabled, className = '', children, ...rest}: ChipProps) {
  return (
    <ToggleButton
      // React Aria's global event types refer to a div, though ToggleButton renders a button.
      {...(rest as unknown as AriaToggleButtonProps)}
      isSelected={!!selected}
      isDisabled={disabled}
      className={chipClasses(!!selected, className)}
    >
      {children}
    </ToggleButton>
  );
}

// A filled action chip shares Chip's presentation and React Aria press handling.
export function ActionChip({
  className,
  ...props
}: Omit<AriaButtonProps, 'className'> & {className?: string}) {
  return <AriaButton {...props} className={chipClasses(true, className)} />;
}
