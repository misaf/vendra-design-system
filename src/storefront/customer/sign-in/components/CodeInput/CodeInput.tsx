'use client';

import React from 'react';
import {Input} from '../../../../../design-system/components/Input/Input.tsx';
import {latin} from '../../../../../design-system/utils/input.js';
import {cx} from '../../../../../design-system/utils/cx.js';

import type {InputProps} from '../../../../../design-system/components/Input/Input.tsx';
export interface CodeInputProps extends Omit<
  InputProps,
  'type' | 'multiline' | 'maxLength' | 'onChange'
> {
  /** The native input, for focusing it or a form library. */
  ref?: React.Ref<HTMLInputElement>;
  /** Digits in the code; default 5. */
  length?: number;
  /** The code so far: digits only. */
  value?: string;
  /** The cleaned code (Latin digits, at most `length`). */
  onChange?: (code: string) => void;
  /** Runs once the code has `length` digits. Submitting from here is the form's choice. */
  onComplete?: (code: string) => void;
  /** Fill the code from the SMS where the browser can (Web OTP: Chrome on Android) while the field
   * is mounted. The SMS's last line must be "@<site domain> #<code>". Default true */
  webOtp?: boolean;
}
// A one-time code field, such as the sign-in code sent by SMS: one input (screen readers and SMS
// autofill handle it better than a box per digit), digits only, Persian digits accepted.
// onChange gets the cleaned code; `onComplete` runs once it has `length` digits (the form decides
// whether to submit, so nothing changes on input unless it asks for it). Where the browser has the
// Web OTP API (Chrome on Android), the code fills itself from an SMS whose last line is
// "@<the site's domain> #<code>", while the field is on screen.
export function CodeInput({
  length = 5,
  value,
  onChange,
  onComplete,
  webOtp = true,
  className,
  ...rest
}: CodeInputProps) {
  const change = (typed: string) => {
    const code = latin(typed).replace(/\D/g, '').slice(0, length);
    onChange?.(code);
    if (onComplete && code.length === length && code !== value) onComplete(code);
  };
  // The SMS can arrive after any number of renders; it fills the code with the latest handlers.
  const latestChange = React.useRef(change);
  React.useLayoutEffect(() => {
    latestChange.current = change;
  });
  React.useEffect(() => {
    if (!webOtp || !('OTPCredential' in window) || !navigator.credentials) return;
    const abort = new AbortController();
    const options: CredentialRequestOptions & {otp: {transport: ['sms']}} = {
      otp: {transport: ['sms']},
      signal: abort.signal
    };
    navigator.credentials
      .get(options)
      .then(otp => {
        if (
          !abort.signal.aborted &&
          otp &&
          'code' in otp &&
          typeof otp.code === 'string' &&
          otp.code
        ) {
          latestChange.current(otp.code);
        }
      })
      .catch(() => {});
    return () => abort.abort();
  }, [webOtp]);
  return (
    <Input
      className={cx('ag-code-input', className)}
      inputMode="numeric"
      autoComplete="one-time-code"
      dir="ltr"
      maxLength={length}
      value={value}
      onChange={change}
      {...rest}
    />
  );
}
