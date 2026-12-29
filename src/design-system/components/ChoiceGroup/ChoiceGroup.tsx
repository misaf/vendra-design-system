'use client';

import React from 'react';
import {
  I18nProvider,
  RadioGroup,
  type RadioGroupProps as AriaRadioGroupProps
} from 'react-aria-components';
import type {RadioGroupProps} from '../RadioGroup/RadioGroup.tsx';
import {useField, FieldMessage} from '../Field/Field.tsx';
import {fieldRoot, fieldLabel} from '../Field/field-styles.ts';
import {usePageLocale} from '../../utils/locale.js';
import {useMergedRef} from '../../utils/refs.js';

export interface ChoiceGroupProps extends Omit<RadioGroupProps, 'required'> {
  /** Fixed column count; otherwise auto-fills tiles of minTileWidth. */
  columns?: number;
  minTileWidth?: number;
}

// A radiogroup of ChoiceTiles on React Aria: arrow keys move and select (mirrored in RTL, following
// the page's language), with one Tab stop. Controlled with `value`, or not with `defaultValue`;
// onChange(value) gets the chosen tile's value, and `name` is the form field it posts under. `legend` renders <fieldset><legend>; the hint or error
// sits under the tiles (see Field).
export function ChoiceGroup({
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
  columns,
  minTileWidth = 140,
  children,
  className,
  style,

  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  'aria-describedby': describedBy,
  'aria-details': details,
  ref,
  ...rest
}: ChoiceGroupProps) {
  const {fieldId, messageId, message, controlProps} = useField({id, hint, error, describedBy});
  const legendId = fieldId + '-legend';
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const wrapped = !!(legend || message);
  const group = (
    <I18nProvider locale={locale}>
      <RadioGroup
        {...(!wrapped && (rest as AriaRadioGroupProps))}
        ref={wrapped ? undefined : rootRef}
        id={fieldId}
        name={name}
        value={value}
        defaultValue={defaultValue}
        onChange={onChange}
        isDisabled={disabled}
        aria-label={legend ? undefined : (label ?? ariaLabel)}
        aria-labelledby={
          [legend && legendId, labelledBy ?? ariaLabelledBy].filter(Boolean).join(' ') || undefined
        }
        aria-details={details}
        aria-describedby={controlProps['aria-describedby']}
        aria-errormessage={controlProps['aria-errormessage']}
        isInvalid={!!error}
        className={`ag-choices tw:component:grid tw:component:gap-3${error ? ' ag-choices--error' : ''}${!wrapped && className ? ` ${className}` : ''}`}
        style={{
          gridTemplateColumns: columns
            ? 'repeat(' + columns + ',minmax(0,1fr))'
            : 'repeat(auto-fill,minmax(' + minTileWidth + 'px,1fr))',
          ...(wrapped ? null : style)
        }}
      >
        {children}
      </RadioGroup>
    </I18nProvider>
  );
  if (!wrapped) return group;
  const hintElement = (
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
        {hintElement}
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
      {hintElement}
    </div>
  );
}
