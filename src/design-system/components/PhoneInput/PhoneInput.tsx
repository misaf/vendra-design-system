'use client';

import React from 'react';

import type {InputProps} from '../Input/Input.tsx';
import {Input} from '../Input/Input.tsx';
import {mobile, phone} from '../../utils/input.js';

export interface PhoneInputProps extends Omit<InputProps, 'type' | 'multiline' | 'onChange'> {
  /** The native input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  /** 'tel' (default) for the customer's own number; 'off' for someone else's, such as a recipient. */
  autoComplete?: string;
  /** What was typed, plus the number as 09xxxxxxxxx when it is an Iranian mobile however it was
   * typed (+98…, 9…), otherwise in Latin digits without spaces, brackets or dashes; and whether it
   * is a mobile. */
  onChange?: (typed: string, phone: {number: string; mobile: boolean}) => void;
}
/** A phone number field: tel keypad, autofill, left to right in Persian, normalised value. */

// A phone number field: the phone keypad on touch screens, autofill, and digits kept left to right
// inside Persian text. onChange(typed, {number, mobile}) gets what the customer types, the number
// (09xxxxxxxxx for an Iranian mobile; otherwise Latin digits without spaces or
// dashes) and whether it is a mobile.
export function PhoneInput({autoComplete = 'tel', onChange, ...rest}: PhoneInputProps) {
  const change = (typed: string) => {
    if (!onChange) return;
    const normalized = mobile(typed);
    onChange(typed, {number: normalized || phone(typed), mobile: normalized !== ''});
  };
  return (
    <Input
      type="tel"
      inputMode="tel"
      dir="ltr"
      autoComplete={autoComplete}
      onChange={change}
      {...rest}
    />
  );
}
