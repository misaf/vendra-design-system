'use client';

import React from 'react';
import {
  Button,
  I18nProvider,
  Label,
  ListBox,
  ListBoxItem,
  Popover,
  Select as AriaSelect,
  SelectValue,
  type SelectProps as AriaSelectProps
} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import {useField, FieldMessage} from '../Field/Field.tsx';
import {fieldRoot, fieldLabel, inputShell} from '../Field/field-styles.ts';
import type {DataAttributes} from '../../utils/root-attributes.js';
import {usePageLocale} from '../../utils/locale.js';
import {useDensity} from '../../utils/density.js';

export interface SelectOption {
  value: string;
  label: string;
  disabled?: boolean;
}
export interface SelectProps
  extends
    Omit<React.HTMLAttributes<HTMLDivElement>, 'onChange' | 'defaultValue' | 'placeholder'>,
    DataAttributes,
    Pick<AriaSelectProps<SelectOption>, 'name' | 'autoComplete' | 'placeholder'> {
  /** The trigger button (the focusable control), for focusing it or a form library. */
  ref?: React.Ref<HTMLButtonElement>;
  label?: string;
  /** Helper text below the control, linked with aria-describedby="{id}-hint" */
  hint?: string;
  /** Error message: danger border, aria-invalid, and aria-errormessage → the hint element */
  error?: string;
  options: (string | SelectOption)[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  required?: boolean;
}

// A labelled pop-up list on React Aria's Select, styled like Input. Options are strings or
// {value, label, disabled}. It takes `value` (or `defaultValue`), onChange(value), and
// `name`/`required`/`autoComplete` for forms (React Aria keeps a
// hidden native select for autofill). A group picker (DatePicker) can own the message: it passes
// aria-invalid and aria-describedby itself, with no hint or error here.
export function Select({
  label,
  hint,
  error,
  options = [],
  placeholder = '',
  disabled,
  required,
  id,
  name,
  value,
  defaultValue,
  onChange,
  className,
  style,
  'aria-describedby': describedBy,
  'aria-invalid': ariaInvalid,
  // The field announces its message through aria-describedby on the trigger.
  'aria-errormessage': _errorMessage,
  ref,
  ...rest
}: SelectProps) {
  const {fieldId, messageId, message, controlProps} = useField({id, hint, error, describedBy});
  const {locale, ref: localeRef} = usePageLocale();
  const density = useDensity();
  const invalid = !!error || ariaInvalid === true || ariaInvalid === 'true';
  const toKey = (selected?: string) =>
    selected == null || selected === '' ? null : String(selected);
  const items: SelectOption[] = options.map(option =>
    typeof option === 'string' ? {value: option, label: option} : option
  );
  return (
    <I18nProvider locale={locale}>
      <AriaSelect
        {...(rest as AriaSelectProps<SelectOption>)}
        ref={localeRef as React.Ref<HTMLDivElement>}
        id={fieldId}
        name={name}
        selectedKey={value === undefined ? undefined : toKey(value)}
        defaultSelectedKey={toKey(defaultValue)}
        onSelectionChange={key => onChange && onChange(key == null ? '' : String(key))}
        placeholder={placeholder}
        isDisabled={disabled}
        isRequired={required}
        isInvalid={invalid}
        validationBehavior="aria"
        aria-describedby={controlProps['aria-describedby']}
        className={`${fieldRoot} ag-select${className ? ` ${className}` : ''}`}
        style={style}
      >
        {label && <Label className={fieldLabel}>{label}</Label>}
        <Button
          ref={ref}
          className={`${inputShell} ag-select__trigger tw:component:w-full tw:component:m-0 tw:component:py-0 tw:component:text-start tw:component:cursor-pointer${invalid ? ' ag-input--error' : ''}${disabled ? ' ag-input--disabled' : ''}`}
        >
          <SelectValue className="ag-select__value tw:component:flex-1 tw:component:min-w-0 tw:component:truncate tw:component:text-base tw:component:text-body tw:component:py-3 tw:component:pe-5h" />
          <Icon name="chevron-down" size={16} className="ag-input__chev" />
        </Button>
        <FieldMessage id={messageId} error={!!error}>
          {message}
        </FieldMessage>
        <Popover
          className="ag-select__popover tw:component:overflow-auto tw:component:bg-card tw:component:border-hair tw:component:border-solid tw:component:border-input tw:component:rounded-sm tw:component:font-body"
          offset={4}
          data-density={density}
        >
          <ListBox className="ag-select__list tw:component:p-1" items={items}>
            {item => (
              <ListBoxItem
                id={String(item.value)}
                textValue={String(item.label)}
                isDisabled={!!item.disabled}
                className="ag-select__option tw:component:flex tw:component:items-center tw:component:min-h-tap tw:component:px-3 tw:component:rounded-xs tw:component:text-base tw:component:text-body tw:component:cursor-pointer"
              >
                {item.label}
              </ListBoxItem>
            )}
          </ListBox>
        </Popover>
      </AriaSelect>
    </I18nProvider>
  );
}
