'use client';

import React from 'react';
import {Switch as AriaSwitch, type SwitchProps as AriaSwitchProps} from 'react-aria-components';
import type {DataAttributes} from '../../utils/root-attributes.js';

export interface SwitchProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>,
    DataAttributes,
    Pick<AriaSwitchProps, 'onChange'> {
  /** The native checkbox input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  label?: React.ReactNode;
}

// An on/off toggle on React Aria (role="switch"): the label is the whole target, and the state shows
// as data-selected, data-focus-visible and data-disabled on it. It takes checked/defaultChecked,
// disabled, name, value and onChange(checked).
export function Switch({
  label,
  checked,
  defaultChecked,
  disabled,
  onChange,
  name,
  value,
  className,
  style,
  ref,
  ...rest
}: SwitchProps) {
  // Preserve native input attributes while React Aria owns label/event forwarding.
  const forwarded: Omit<
    React.InputHTMLAttributes<HTMLElement>,
    'onChange' | 'value' | 'checked' | 'defaultChecked'
  > = rest;
  return (
    <AriaSwitch
      {...(forwarded as AriaSwitchProps)}
      inputRef={ref}
      name={name}
      value={value == null ? undefined : String(value)}
      isSelected={checked}
      defaultSelected={defaultChecked}
      isDisabled={disabled}
      onChange={onChange}
      className={`ag-switch tw:component:inline-flex tw:component:items-center tw:component:gap-3 tw:component:font-body tw:component:text-base tw:component:cursor-pointer${className ? ` ${className}` : ''}`}
      style={style}
    >
      <span className="ag-switch__track tw:component:relative tw:component:flex-none tw:component:rounded-pill tw:component:bg-input">
        <span className="ag-switch__thumb tw:component:absolute tw:component:bg-raised"></span>
      </span>
      {label && <span>{label}</span>}
    </AriaSwitch>
  );
}
