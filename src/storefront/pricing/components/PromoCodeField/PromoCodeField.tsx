'use client';

import React from 'react';
import {Button} from '../../../../design-system/components/Button/Button.tsx';
import {Icon} from '../../../../design-system/components/Icon/Icon.tsx';
import {Input} from '../../../../design-system/components/Input/Input.tsx';
import {cx} from '../../../../design-system/utils/cx.js';
import {usePageLocale} from '../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useMergedRef} from '../../../../design-system/utils/refs.js';

import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

export interface PromoCodeFieldProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'onChange' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The field's id (its label and error hang off it). Default "ag-promo tw:component:flex tw:component:flex-col tw:component:gap-2" */
  id?: string;
  /** The code as typed; leave out to let the field keep it */
  value?: string;
  onChange?: (value: string) => void;
  /** Apply pressed, or Enter in the field, with a non-empty code (trimmed). Check it and set `applied` or `error` */
  onApply?: (code: string) => void;
  /** Why the code was refused ("This code needs a subtotal of 4,000,000 Toman."); focuses the field */
  error?: string;
  /** The accepted code as the customer should read it ("ROSES15 · 15% off"); replaces the field with it and Remove */
  applied?: React.ReactNode;
  onRemove?: () => void;
  /** While the app checks the code with the server: Apply shows a spinner */
  busy?: boolean;
  /** Tuck the field behind a "Have a promo code?" disclosure button (aria-expanded) that opens it and
   * focuses it. It opens by itself whenever there is a code: `value`, `error` or `applied`. */
  collapsible?: boolean;
  /** With `collapsible`: start open even without a code */
  defaultOpen?: boolean;
  /** Defaults: built-in "Promo code" / "Apply" / "Remove code" / "Have a promo code?" in the page's language */
  label?: string;
  applyLabel?: string;
  removeLabel?: string;
  revealLabel?: string;
  className?: string;
  style?: React.CSSProperties;
}
/** A discount code field with Apply inside it, then the applied code with Remove. */

// A discount code: a field with Apply inside its end, then, once the app accepts the code, a status
// line ("ROSES15 · 15% off") with Remove. The app checks the code (onApply gets it trimmed) and says
// why it was refused in `error`. No <form> of its own, so it can sit inside a checkout form: Enter
// in the field applies. Focus follows: to the field when a code is refused or removed, to Remove
// once one is applied (the status line is announced). `collapsible` tucks the field behind a
// "Have a promo code?" disclosure button that opens it and moves focus into it; it opens by itself
// once there is a code (typed, prefilled from a link or campaign, refused or applied).
export function PromoCodeField({
  id = 'ag-promo',
  value,
  onChange,
  onApply,
  error,
  applied,
  onRemove,
  busy = false,
  collapsible = false,
  defaultOpen = false,
  label,
  applyLabel,
  removeLabel,
  revealLabel,
  className,
  style,
  ref,
  ...rest
}: PromoCodeFieldProps) {
  const {locale, ref: localeRef} = usePageLocale();
  const rootRef = useMergedRef(localeRef, ref);
  const text = useMessages(
    'PromoCodeField',
    messages,
    {label, apply: applyLabel, remove: removeLabel, reveal: revealLabel},
    locale
  );
  const [draft, setDraft] = React.useState('');
  const code = value ?? draft;
  const [open, setOpen] = React.useState(defaultOpen || Boolean(code || error || applied));
  // A refusal shows at once, even if the field was tucked away while the code was being checked,
  // so the error (and the focus move to the field below) is never hidden.
  const expanded = !collapsible || open || Boolean(error);
  const focusOnOpen = React.useRef(false);
  // Each new code, refusal or applied code (a campaign link, an answer from the server) opens the
  // field, so it is still open after Remove.
  const [previous, setPrevious] = React.useState({value, error, applied});
  if (value !== previous.value || error !== previous.error || applied !== previous.applied) {
    setPrevious({value, error, applied});
    if (value || error || applied) setOpen(true);
  }
  React.useEffect(() => {
    if (!open || !focusOnOpen.current) return;
    focusOnOpen.current = false;
    document.getElementById(id)?.focus();
  }, [open, id]);
  const appliedRef = React.useRef<HTMLDivElement>(null);
  const before = React.useRef({applied, error});
  React.useEffect(() => {
    const was = before.current;
    before.current = {applied, error};
    if (applied && !was.applied) appliedRef.current?.querySelector('button')?.focus();
    else if ((!applied && was.applied) || (error && error !== was.error))
      document.getElementById(id)?.focus();
  }, [applied, error, id]);
  const change = (next: string) => {
    if (value === undefined) setDraft(next);
    onChange?.(next);
  };
  const apply = () => {
    if (!busy && code.trim()) onApply?.(code.trim());
  };
  return (
    <div
      {...rest}
      ref={rootRef}
      className={cx(
        'ag-promo tw:component:flex tw:component:flex-col tw:component:gap-2',
        className
      )}
      style={style}
    >
      {applied ? (
        <div
          ref={appliedRef}
          className="ag-promo__applied tw:component:flex tw:component:items-center tw:component:justify-between tw:component:gap-3 tw:component:text-sm"
          role="status"
        >
          <span className="ag-promo__code tw:component:flex tw:component:items-center tw:component:gap-2">
            <Icon name="tag" size={16} />
            {applied}
          </span>
          <Button variant="ghost" size="sm" onClick={onRemove}>
            {text.remove}
          </Button>
        </div>
      ) : (
        <>
          {collapsible ? (
            <Button
              variant="ghost"
              size="sm"
              iconEnd="chevron-down"
              className="ag-promo__toggle tw:component:self-start"
              aria-expanded={expanded}
              aria-controls={id + '-panel'}
              onClick={() => {
                focusOnOpen.current = !open;
                setOpen(!open);
              }}
            >
              {text.reveal}
            </Button>
          ) : null}
          <div
            id={id + '-panel'}
            className="ag-promo__panel tw:component:flex tw:component:flex-col tw:component:gap-2"
            hidden={!expanded}
          >
            <label
              id={id + '-label'}
              className={collapsible ? 'ag-sr-only' : 'ag-field__label'}
              htmlFor={id}
            >
              {text.label}
            </label>
            <div className="ag-promo__row tw:component:grid tw:component:grid-cols-[minmax(0,1fr)] tw:component:gap-2">
              <Input
                id={id}
                aria-labelledby={id + '-label'}
                value={code}
                onChange={change}
                onKeyDown={event => {
                  if (event.key !== 'Enter') return;
                  event.preventDefault();
                  apply();
                }}
                error={error}
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                dir="ltr"
              />
              <div className="ag-promo__apply tw:component:[grid-area:1/1] tw:component:self-center tw:component:justify-self-end tw:component:me-[6px] tw:component:relative tw:component:z-[1]">
                <Button variant="ghost" size="sm" loading={busy} onClick={apply}>
                  {text.apply}
                </Button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
