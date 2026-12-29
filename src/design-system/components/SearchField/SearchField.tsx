'use client';

import React from 'react';

import type {DataAttributes} from '../../utils/root-attributes.js';

import {
  Button,
  Input as AriaInput,
  Label,
  SearchField as AriaSearchField,
  type SearchFieldProps as AriaSearchFieldProps
} from 'react-aria-components';
import {Icon} from '../Icon/Icon.jsx';
import {useField, FieldMessage} from '../Field/Field.tsx';
import {fieldRoot, fieldLabel, inputShell, textControl} from '../Field/field-styles.ts';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

export interface SearchFieldProps
  extends
    Omit<
      React.InputHTMLAttributes<HTMLInputElement>,
      'onChange' | 'onSubmit' | 'value' | 'defaultValue' | 'type'
    >,
    DataAttributes,
    Pick<AriaSearchFieldProps, 'value' | 'defaultValue' | 'onChange' | 'onSubmit' | 'onClear'> {
  /** The native input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  label?: string;
  /** Helper text below the control, linked with aria-describedby="{id}-hint" */
  hint?: string;
  /** Error message: danger border, aria-invalid, and aria-errormessage → the hint element */
  error?: string;
  /** The clear button's accessible name. Default: "Clear search" in the current language */
  clearLabel?: string;
}
/** React Aria SearchField styled like Input: Esc or the clear button empties it, Enter submits. */

// A search box on React Aria's SearchField, styled like Input: a search icon, the text, and a clear
// button once there is text. Esc clears the text, Enter calls onSubmit(value). value or defaultValue
// and onChange(value) work as React Aria's; the native attributes (name, placeholder,
// autoComplete…) go to the real input.
export function SearchField({
  label,
  hint,
  error,
  clearLabel,
  disabled,
  id,
  value,
  defaultValue,
  onChange,
  onSubmit,
  onClear,
  className,
  style,
  'aria-label': ariaLabel,
  'aria-labelledby': labelledBy,
  'aria-describedby': describedBy,
  ref,
  ...rest
}: SearchFieldProps) {
  const {fieldId, messageId, message, controlProps} = useField({id, hint, error, describedBy});
  const text = useMessages('SearchField', messages, {clear: clearLabel});
  // Clicking the padding around the control (or its icon) focuses the control.
  const focusControl = (event: React.MouseEvent<HTMLSpanElement>) => {
    if (event.target === event.currentTarget) document.getElementById(fieldId)?.focus();
  };
  return (
    <AriaSearchField
      id={fieldId}
      value={value}
      defaultValue={defaultValue}
      onChange={onChange}
      onSubmit={onSubmit}
      onClear={onClear}
      isDisabled={disabled}
      isInvalid={!!error}
      validationBehavior="aria"
      aria-label={ariaLabel}
      aria-labelledby={labelledBy}
      aria-describedby={controlProps['aria-describedby']}
      aria-errormessage={controlProps['aria-errormessage']}
      className={`ag-search ${fieldRoot}${className ? ` ${className}` : ''}`}
      style={style}
    >
      {label && <Label className={fieldLabel}>{label}</Label>}
      <span
        className={`${inputShell}${error ? ' ag-input--error' : ''}${disabled ? ' ag-input--disabled' : ''}`}
        onClick={focusControl}
      >
        <Icon name="search" size={18} />
        <AriaInput {...rest} ref={ref} className={textControl} />
        <Button
          className="ag-search__clear tw:component:inline-grid tw:component:place-items-center tw:component:flex-none tw:component:size-tap tw:component:me-[calc(var(--space-3)*-1)] tw:component:p-0 tw:component:border-0 tw:component:rounded-[50%] tw:component:bg-transparent tw:component:text-quiet tw:component:cursor-pointer"
          aria-label={text.clear}
        >
          <Icon name="x" size={16} />
        </Button>
      </span>
      <FieldMessage id={messageId} error={!!error}>
        {message}
      </FieldMessage>
    </AriaSearchField>
  );
}
