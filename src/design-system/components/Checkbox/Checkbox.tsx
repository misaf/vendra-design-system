'use client';

import React from 'react';
import {
  Checkbox as AriaCheckbox,
  type CheckboxProps as AriaCheckboxProps
} from 'react-aria-components';
import {checkRoot, checkBox} from './check-styles.ts';
import {Icon} from '../Icon/Icon.tsx';
import {useField, FieldMessage} from '../Field/Field.tsx';

import type {DataAttributes} from '../../utils/root-attributes.js';

export interface CheckboxProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange'>,
    DataAttributes,
    Pick<AriaCheckboxProps, 'onChange'> {
  /** The native checkbox input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  label?: React.ReactNode;
  /** Helper text below the control, linked with aria-describedby="{id}-hint" */
  hint?: React.ReactNode;
  /** Error message: danger border, aria-invalid, and aria-errormessage → the hint element */
  error?: React.ReactNode;
}

// A checkbox on React Aria: the label is the whole target, and the state shows as data-selected,
// data-focus-visible and data-disabled on it. It takes checked/defaultChecked, disabled, required,
// name, value and onChange(checked). With a hint or error, the pair is
// wrapped in .ag-field and the message is linked to the checkbox (see Field).
export function Checkbox({
  label,
  hint,
  error,
  disabled,
  required,
  checked,
  defaultChecked,
  onChange,
  name,
  value,
  id,
  className,
  style,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: CheckboxProps) {
  const {messageId, message, controlProps} = useField({id, hint, error, describedBy});
  // Preserve the legacy native-input attribute API while React Aria owns label/event forwarding.
  const forwarded: Omit<
    React.InputHTMLAttributes<HTMLElement>,
    'onChange' | 'value' | 'checked' | 'defaultChecked'
  > = rest;
  const box = (
    <AriaCheckbox
      {...(forwarded as AriaCheckboxProps)}
      inputRef={ref}
      id={id}
      name={name}
      value={value == null ? undefined : String(value)}
      isSelected={checked}
      defaultSelected={defaultChecked}
      isDisabled={disabled}
      isRequired={required}
      isInvalid={!!error}
      aria-describedby={controlProps['aria-describedby']}
      aria-errormessage={controlProps['aria-errormessage']}
      onChange={onChange}
      className={`${checkRoot} ag-check--checkbox${error ? ' ag-check--error' : ''}${disabled ? ' ag-check--disabled' : ''}${!message && className ? ` ${className}` : ''}`}
      style={message ? undefined : style}
    >
      <span className={`${checkBox} tw:component:rounded-xs`}>
        <Icon name="check" size={14} />
      </span>
      {label && <span>{label}</span>}
    </AriaCheckbox>
  );
  if (!message) return box;
  return (
    <div
      className={`ag-field ag-field--utilities ag-field--check tw:component:flex tw:component:flex-col tw:component:gap-1 tw:component:font-body${className ? ` ${className}` : ''}`}
      style={style}
    >
      {box}
      <FieldMessage id={messageId} error={!!error}>
        {message}
      </FieldMessage>
    </div>
  );
}
