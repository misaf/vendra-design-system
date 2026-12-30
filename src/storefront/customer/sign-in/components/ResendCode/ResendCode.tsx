'use client';

import React from 'react';
import {Button} from '../../../../../design-system/components/Button/Button.tsx';
import {format} from '../../../../../design-system/utils/format.js';
import {useLocaleConfig, usePageLocale} from '../../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useTrack} from '../../../../../design-system/utils/track.js';
import {useMergedRef} from '../../../../../design-system/utils/refs.js';

import type {RootAttributes} from '../../../../../design-system/utils/root-attributes.js';

export interface ResendCodeProps extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The wait before another code can be asked for, in seconds; it starts when the component mounts. Default 60 */
  seconds?: number;
  /** Send the code again; the wait starts over. */
  onResend?: () => void;
  /** The button's text. Default: "Send a new code" in the page language */
  resendLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}

// "Send a new code" for a one-time code, after a wait. The wait runs on the clock, not on timer
// ticks, so it is right when the customer comes back from reading the SMS (browsers slow timers in
// background tabs). While it runs, the time left shows as text; when it ends, the button appears and
// a polite status says so once. Pressing it calls onResend, starts the wait again and reports
// `code_resent` (VendraProvider's onEvent).
export function ResendCode({
  seconds = 60,
  onResend,
  resendLabel,
  className,
  style,
  ref,
  ...rest
}: ResendCodeProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages('ResendCode', messages, {resend: resendLabel}, locale);
  const config = useLocaleConfig(locale);
  const language = config.code;
  const track = useTrack();
  const endsAt = React.useRef(0);
  const [left, setLeft] = React.useState(seconds);
  const [ready, setReady] = React.useState(false);
  const start = React.useCallback(() => {
    endsAt.current = Date.now() + seconds * 1000;
    // oxlint-disable-next-line react/set-state-in-effect -- Reset against the actual mounted browser clock.
    setLeft(seconds);
    setReady(false);
  }, [seconds]);
  React.useEffect(start, [start]);
  const ticking = left > 0;
  React.useEffect(() => {
    if (!ticking) return;
    const tick = () => {
      const remaining = Math.max(0, Math.ceil((endsAt.current - Date.now()) / 1000));
      setLeft(remaining);
      if (!remaining) setReady(true);
    };
    const timer = setInterval(tick, 250);
    // Coming back to the tab updates at once rather than on the next (throttled) tick.
    document.addEventListener('visibilitychange', tick);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', tick);
    };
  }, [ticking]);
  const time =
    format.number(Math.floor(left / 60), language) +
    ':' +
    format.number(left % 60, language).padStart(2, format.number(0, language));
  return (
    <div
      {...rest}
      ref={rootRef}
      className={`ag-resend tw:component:flex tw:component:flex-col tw:component:items-start tw:component:gap-2${className ? ` ${className}` : ''}`}
      style={style}
    >
      {left > 0 ? (
        <p className="ag-resend__wait tw:component:m-0 tw:component:text-quiet tw:component:text-sm tw:component:tabular-nums">
          {text.wait.replace('{time}', config.dir === 'rtl' ? '\u2066' + time + '\u2069' : time)}
        </p>
      ) : (
        <Button
          variant="secondary"
          iconStart="rotate-ccw"
          onClick={() => {
            start();
            track('code_resent');
            if (onResend) onResend();
          }}
        >
          {text.resend}
        </Button>
      )}
      <span role="status" className="ag-sr-only">
        {ready && left <= 0 ? text.ready : ''}
      </span>
    </div>
  );
}
