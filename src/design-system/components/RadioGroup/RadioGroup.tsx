'use client';

import React from 'react';
import {
  I18nProvider,
  RadioGroup as AriaRadioGroup,
  type RadioGroupProps as AriaRadioGroupProps
} from 'react-aria-components';
import {useField, FieldMessage} from '../Field/Field.tsx';
import {fieldRoot, fieldLabel} from '../Field/field-styles.ts';
import {usePageLocale} from '../../utils/locale.js';
import {useMergedRef} from '../../utils/refs.js';

import type {RootAttributes} from '../../utils/root-attributes.js';

export interface RadioGroupProps
  extends
    Omit<RootAttributes<HTMLElement>, 'onChange' | 'defaultValue'>,
    Pick<AriaRadioGroupProps, 'value' | 'defaultValue' | 'onChange'> {
  /** The outer element (a fieldset with `legend`). */
  ref?: React.Ref<HTMLElement>;
  /** aria-label (or use labelledBy) */
  label?: string;
  labelledBy?: string;
  /** Visible group label → renders <fieldset><legend> (legend labels the radiogroup). Overrides label/labelledBy. */
  legend?: React.ReactNode;
  /** Helper text under the radios, linked with aria-describedby */
  hint?: React.ReactNode;
  /** Error text: aria-invalid + aria-errormessage on the radiogroup */
  error?: React.ReactNode;
  id?: string;
  /** Form field name; the chosen Radio's value is posted under it */
  name?: string;
  /** Turns every Radio off */
  disabled?: boolean;
  required?: boolean;
  /** Radios */
  children: React.ReactNode;
}

// A list of Radios on React Aria's RadioGroup: one Tab stop, arrow keys move and select (mirrored
// in RTL, following the page's language). Controlled with `value`, or not with `defaultValue`;
// onChange(value) gets the chosen Radio's value, and `name` is the form field it posts under.
// `legend` renders <fieldset><legend>; the hint or error sits under the radios (see Field).
export function RadioGroup({
  label,
  labelledBy,
  legend,
  hint,
  error,
  id,
  name,
  value,
  defaultValue,
  onChange,
  disabled,
  required,
  children,
  className,
  style,

  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': describedBy,
  'aria-details': details,
  ref,
  ...rest
}: RadioGroupProps) {
  const {fieldId, messageId, message, controlProps} = useField({id, hint, error, describedBy});
  const legendId = fieldId + '-legend';
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const wrapped = !!(legend || message);
  const group = (
    <I18nProvider locale={locale}>
      <AriaRadioGroup
        {...(!wrapped && (rest as AriaRadioGroupProps))}
        ref={wrapped ? undefined : rootRef}
        id={fieldId}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        isDisabled={disabled}
        isRequired={required}
        isInvalid={!!error}
        validationBehavior="aria"
        aria-label={legend ? undefined : (label ?? ariaLabel)}
        aria-labelledby={
          [legend && legendId, labelledBy ?? ariaLabelledBy].filter(Boolean).join(' ') || undefined
        }
        aria-details={details}
        aria-describedby={controlProps['aria-describedby']}
        aria-errormessage={controlProps['aria-errormessage']}
        className={`ag-radios tw:component:flex tw:component:flex-col tw:component:gap-3${!wrapped && className ? ` ${className}` : ''}`}
        style={wrapped ? undefined : style}
      >
        {children}
      </AriaRadioGroup>
    </I18nProvider>
  );
  if (!wrapped) return group;
  const messageElement = (
    <FieldMessage id={messageId} error={!!error}>
      {message}
    </FieldMessage>
  );
  if (legend)
    return (
      <fieldset
        {...rest}
        ref={rootRef}
        className={`ag-fieldset ${fieldRoot}${className ? ` ${className}` : ''}`}
        style={style}
      >
        <legend id={legendId} className={fieldLabel}>
          {legend}
        </legend>
        {group}
        {messageElement}
      </fieldset>
    );
  return (
    <div
      {...rest}
      ref={rootRef}
      className={className ? `${fieldRoot} ${className}` : fieldRoot}
      style={style}
    >
      {group}
      {messageElement}
    </div>
  );
}
