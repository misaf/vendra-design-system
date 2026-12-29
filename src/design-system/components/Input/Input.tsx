'use client';

import React from 'react';

import type {DataAttributes} from '../../utils/root-attributes.js';

import {
  Input as AriaInput,
  Label,
  TextArea,
  TextField,
  type TextFieldProps
} from 'react-aria-components';
import {Icon} from '../Icon/Icon.jsx';
import {useField, FieldMessage} from '../Field/Field.tsx';
import {fieldRoot, fieldLabel, inputShell, textControl} from '../Field/field-styles.ts';

export interface InputProps
  extends
    Omit<React.InputHTMLAttributes<HTMLInputElement>, 'onChange' | 'value' | 'defaultValue'>,
    DataAttributes,
    Pick<TextFieldProps, 'value' | 'defaultValue' | 'onChange'> {
  /** The native input (textarea with `multiline`), for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement | HTMLTextAreaElement>;
  label?: string;
  /** Helper text below the control, linked with aria-describedby="{id}-hint" */
  hint?: string;
  /** Error message: danger border, aria-invalid, and aria-errormessage → the hint element */
  error?: string;
  iconStart?: string;
  /** Render a textarea (gift notes) */
  multiline?: boolean;
  rows?: number;
}

// A labelled text field (or textarea with `multiline`) on React Aria's TextField. The label text
// stays inside <label>; the hint or error sits under the control and is linked to it (see Field).
// value or defaultValue and onChange(value) work as React Aria's; the native attributes (type,
// required, autoComplete, dir…) go to the real input.
export function Input({
  label,
  hint,
  error,
  iconStart,
  multiline,
  disabled,
  id,
  value,
  defaultValue,
  onChange,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: InputProps) {
  const {fieldId, messageId, message, controlProps} = useField({id, hint, error, describedBy});
  // The legacy public API uses input DOM attributes for both native control types.
  const nativeProps: React.InputHTMLAttributes<HTMLInputElement | HTMLTextAreaElement> = rest;
  // Clicking the padding around the control (or its icon) focuses the control.
  const focusControl = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (event.target === event.currentTarget) document.getElementById(fieldId)?.focus();
  };
  return (
    <TextField
      id={fieldId}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      isDisabled={disabled}
      isInvalid={!!error}
      validationBehavior="aria"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={controlProps['aria-describedby']}
      aria-errormessage={controlProps['aria-errormessage']}
      className={className ? `${fieldRoot} ${className}` : fieldRoot}
      style={style}
    >
      {label && <Label className={fieldLabel}>{label}</Label>}
      <span
        className={`${inputShell}${error ? ' ag-input--error' : ''}${disabled ? ' ag-input--disabled' : ''}`}
        onClick={focusControl}
      >
        {iconStart && <Icon name={iconStart} size={18} />}
        {multiline ? (
          <TextArea
            {...nativeProps}
            ref={ref as React.Ref<HTMLTextAreaElement>}
            className={`${textControl} tw:component:resize-y tw:component:min-h-[96px]`}
          />
        ) : (
          <AriaInput {...rest} ref={ref as React.Ref<HTMLInputElement>} className={textControl} />
        )}
      </span>
      <FieldMessage id={messageId} error={!!error}>
        {message}
      </FieldMessage>
    </TextField>
  );
}
