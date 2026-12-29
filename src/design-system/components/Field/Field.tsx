'use client';

import React from 'react';

import type {RootAttributes} from '../../utils/root-attributes.js';

export interface UseFieldOptions {
  /** The control's id; generated when omitted. */
  id?: string;
  hint?: React.ReactNode;
  /** Replaces the hint and marks the control invalid. */
  error?: React.ReactNode;
  /** Extra ids for aria-describedby, after the message. */
  describedBy?: string;
}
export interface FieldState {
  fieldId: string;
  /** Id of the hint/error element. */
  messageId: string;
  /** The error, or the hint when there is no error. */
  message: React.ReactNode;
  /** aria-invalid, aria-describedby and aria-errormessage for the control. */
  controlProps: {
    'aria-invalid'?: true;
    'aria-describedby'?: string;
    'aria-errormessage'?: string;
  };
}
/** Ids and ARIA wiring shared by every form control. */
export interface FieldMessageProps extends RootAttributes<HTMLSpanElement> {
  /** The message element. */
  ref?: React.Ref<HTMLSpanElement>;
  id: string;
  /** Styles the message as an error. */
  error?: boolean;
  children?: React.ReactNode;
}
// The ids and ARIA wiring every form control shares. The hint (or the error, which replaces it)
// sits outside the label and is linked with aria-describedby; an error also sets aria-invalid
// and aria-errormessage. Spread `controlProps` onto the control after any other props.
export function useField({id, hint, error, describedBy}: UseFieldOptions): FieldState {
  const generatedId = React.useId();
  const fieldId = id || generatedId;
  const messageId = fieldId + '-hint';
  const message = error || hint;
  return {
    fieldId,
    messageId,
    message,
    controlProps: {
      'aria-invalid': error ? true : undefined,
      'aria-describedby':
        [message && messageId, describedBy].filter(Boolean).join(' ') || undefined,
      'aria-errormessage': error ? messageId : undefined
    }
  };
}

// The hint or error under a control. Renders nothing without a message.
export function FieldMessage({id, error, children, ref, ...rest}: FieldMessageProps) {
  if (!children) return null;
  return (
    <span
      {...rest}
      ref={ref}
      id={id}
      className={`ag-field__hint ag-field__hint--utilities tw:component:text-xs ${error ? 'ag-field__hint--error tw:component:text-[color:var(--danger)]' : 'tw:component:text-quiet'}`}
    >
      {children}
    </span>
  );
}
