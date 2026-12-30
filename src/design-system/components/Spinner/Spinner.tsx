'use client';

import React from 'react';
import type {RootAttributes} from '../../utils/root-attributes.js';
import {useMessages} from '../../utils/messages.js';
import {messages} from './messages.ts';

export interface SpinnerProps extends Omit<RootAttributes<HTMLSpanElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLSpanElement>;
  /** Diameter in px. Default 20 */
  size?: number;
  /** What is loading, announced politely. Default: "Loading" in the current language */
  label?: string;
  /** Hide it from screen readers; something else announces the wait (Button's loadingLabel) */
  decorative?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

// A spinning ring in the current text colour, for a wait of unknown length. On its own it is a
// polite status that announces `label` ("Loading" by default); `decorative` hides it from screen
// readers when something else says what is happening (Button's `loadingLabel`).
export function Spinner({
  size = 20,
  label,
  decorative,
  className = '',
  style,
  ref,
  ...rest
}: SpinnerProps) {
  const text = useMessages('Spinner', messages, {label});
  const ring = (
    <span
      {...(decorative ? rest : undefined)}
      ref={decorative ? ref : undefined}
      className={`ag-spin tw:component:inline-block tw:component:box-border tw:component:border-[2px] tw:component:border-solid tw:component:border-current tw:component:border-e-transparent tw:component:rounded-[50%] tw:component:flex-none ${decorative ? className : ''}`.trim()}
      style={{width: size, height: size, ...(decorative ? style : null)}}
      aria-hidden="true"
    />
  );
  if (decorative) return ring;
  return (
    <span
      {...rest}
      ref={ref}
      role="status"
      className={`ag-spinner tw:component:inline-flex tw:component:align-middle ${className}`.trim()}
      style={style}
    >
      {ring}
      <span className="ag-sr-only">{text.label}</span>
    </span>
  );
}
