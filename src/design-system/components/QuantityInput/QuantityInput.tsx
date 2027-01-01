'use client';

import React from 'react';
import {
  Button,
  Group,
  I18nProvider,
  Input,
  NumberField,
  type NumberFieldProps
} from 'react-aria-components';
import {Icon} from '../Icon/Icon.tsx';
import type {VariantProps} from 'tailwind-variants/lite';
import type {AriaWidgetAttributes} from '../../utils/root-attributes.js';
import {quantityStyles, quantityButton, quantityValue} from './quantity-styles.ts';
import {usePageLocale} from '../../utils/locale.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.js';

export interface QuantityStepperProps
  extends
    AriaWidgetAttributes<HTMLDivElement>,
    Pick<NumberFieldProps, 'value' | 'defaultValue' | 'onChange'> {
  /** The native number input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  min?: number;
  max?: number;
  /** During updates both buttons are disabled; at either bound only that side is disabled. */
  disabled?: boolean;
  size?: NonNullable<VariantProps<typeof quantityStyles>['size']>;
  labels?: {decrease: string; increase: string; value?: string};
}

// A −/+ quantity control on React Aria's NumberField, controlled (`value`) or not (`defaultValue`),
// clamped to min..max. The count is a text field (React Aria drops the spinbutton role, which
// VoiceOver can't focus): type a number, or use ↑/↓, Home/End or the buttons (which, as in React Aria, are left out of the Tab order). Digits follow the page's
// language.
export function QuantityInput({
  value,
  defaultValue = 1,
  min = 1,
  max = 99,
  onChange,
  disabled,
  size = 'md',
  labels,
  className,
  ref,
  ...rest
}: QuantityStepperProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const text = useMessages('QuantityInput', messages, labels, locale);
  const [uncontrolledValue, setUncontrolledValue] = React.useState(defaultValue);
  const quantity = value ?? uncontrolledValue;
  return (
    <I18nProvider locale={locale}>
      {/* NumberField keeps the text it first formatted, so a new locale (the page's lang, read
          before the first paint) gets a fresh field. */}
      <NumberField
        {...rest}
        key={locale}
        ref={localeRef as React.Ref<HTMLDivElement>}
        value={quantity}
        minValue={min}
        maxValue={max}
        step={1}
        isDisabled={disabled}
        aria-label={rest['aria-label'] ?? text.value}
        onChange={next => {
          if (Number.isNaN(next)) return;
          if (value === undefined) setUncontrolledValue(next);
          if (onChange) onChange(next);
        }}
        className={`ag-qty-root${className ? ` ${className}` : ''}`}
      >
        <Group className={quantityStyles({size, class: disabled ? 'ag-qty--disabled' : undefined})}>
          <Button slot="decrement" aria-label={text.decrease} className={quantityButton}>
            <Icon name="minus" size={16} />
          </Button>
          <Input ref={ref} className={quantityValue} />
          <Button slot="increment" aria-label={text.increase} className={quantityButton}>
            <Icon name="plus" size={16} />
          </Button>
        </Group>
      </NumberField>
    </I18nProvider>
  );
}
