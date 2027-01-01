'use client';

import React from 'react';
import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

export type PaymentState =
  | 'redirecting'
  | 'verifying'
  | 'paid'
  | 'cancelled'
  | 'failed'
  | 'pending';

export interface PaymentStatusProps extends RootAttributes<HTMLDivElement> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  status: PaymentState;
  /** Formatted by the app: format.money(total, {currency, lang, currencies}) */
  amount?: React.ReactNode;
  /** The store's order number, e.g. "VN-10522" */
  orderNumber?: string;
  /** The bank's tracking code (RRN / reference) once it has one */
  reference?: string;
  /** The gateway's name in the page language, e.g. "Zarinpal"; default "the bank" */
  gateway?: string;
  /** redirecting: where the gateway expects the browser, as the backend gives it. POST sends `fields` as a form. */
  redirect?: {url: string; method?: 'GET' | 'POST'; fields?: Record<string, string>};
  /** Milliseconds before redirecting submits by itself; null waits for the button. Default 1500 */
  redirectDelay?: number | null;
  /** failed / cancelled: "Pay again" */
  onRetry?: () => void;
  /** failed / cancelled: "Choose another method" */
  onOtherMethod?: () => void;
  /** pending: "Check again" asks the store to verify once more */
  onCheckAgain?: () => void;
  /** pending / failed: "Call us", e.g. "tel:+989121234567" */
  supportHref?: string;
  /** Default 2 */
  headingLevel?: 1 | 2 | 3 | 4;
  /** More actions after the built-in ones */
  children?: React.ReactNode;
  className?: string;
  style?: React.CSSProperties;
}
/** The handoff to a bank gateway and back: redirecting, verifying, paid, cancelled, failed, or pending (don't pay twice). */

import {Button} from '../../../../design-system/components/Button/Button.tsx';
import {
  DetailList,
  type DetailListRow
} from '../../../../design-system/components/DetailList/DetailList.tsx';
import {
  EmptyState,
  type EmptyStateProps
} from '../../../../design-system/components/EmptyState/EmptyState.tsx';
import {Spinner} from '../../../../design-system/components/Spinner/Spinner.tsx';
import {usePageLocale} from '../../../../design-system/utils/locale.js';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';
import {useTrack} from '../../../../design-system/utils/track.js';
import {useMergedRef} from '../../../../design-system/utils/refs.js';

const RESULTS: readonly PaymentState[] = ['paid', 'cancelled', 'failed', 'pending'];
const LOOK: Record<PaymentState, {icon?: string; tone: NonNullable<EmptyStateProps['tone']>}> = {
  redirecting: {tone: 'neutral'},
  verifying: {tone: 'neutral'},
  paid: {icon: 'circle-check', tone: 'accent'},
  cancelled: {icon: 'circle-x', tone: 'neutral'},
  failed: {icon: 'circle-alert', tone: 'danger'},
  pending: {icon: 'clock', tone: 'neutral'}
};

// The trip to the bank's payment page and back. `redirecting` sends the browser to the gateway
// (`redirect`: its URL, GET or POST, and the fields it expects) with a button in case that doesn't
// happen; `verifying` waits while the store confirms with the bank; then `paid`, `cancelled`,
// `failed` (pay again or choose another method) or `pending`: the bank hasn't confirmed, so the
// customer must not pay twice. When the status changes, focus moves to the new heading. Each answer
// (paid, cancelled, failed, pending) reports `payment_result` once (VendraProvider's onEvent).
export function PaymentStatus({
  status,
  amount,
  orderNumber,
  reference,
  gateway,
  redirect,
  redirectDelay = 1500,
  onRetry,
  onOtherMethod,
  onCheckAgain,
  supportHref,
  headingLevel = 2,
  children,
  className = '',
  style,
  ref,
  ...rest
}: PaymentStatusProps) {
  // The wording follows the nearest lang, as the page around it is written.
  const {locale, ref: rootRef} = usePageLocale();
  const mergedRef = useMergedRef(rootRef, ref);
  const text = useMessages('PaymentStatus', messages, {}, locale);
  const formRef = React.useRef<HTMLFormElement>(null);
  const firstStatus = React.useRef<PaymentState | null>(status);
  const reported = React.useRef<PaymentState | null>(null);
  const track = useTrack();
  const look = LOOK[status] || LOOK.pending;
  const waiting = status === 'redirecting' || status === 'verifying';

  React.useEffect(() => {
    if (status === firstStatus.current) return;
    firstStatus.current = null;
    const heading =
      rootRef.current && rootRef.current.querySelector<HTMLElement>('.ag-empty__title');
    if (!heading) return;
    heading.setAttribute('tabindex', '-1');
    heading.focus();
  }, [status, rootRef]);

  React.useEffect(() => {
    if (!RESULTS.includes(status) || reported.current === status) return;
    reported.current = status;
    track('payment_result', {status, transaction_id: orderNumber});
  }, [status, orderNumber, track]);

  React.useEffect(() => {
    if (status !== 'redirecting' || !redirect || redirectDelay == null) return;
    const timer = setTimeout(() => formRef.current && formRef.current.submit(), redirectDelay);
    return () => clearTimeout(timer);
  }, [status, redirect, redirectDelay]);

  const words = text[status] || text.pending;
  const actions: React.ReactNode[] = [];
  if (status === 'redirecting' && redirect) {
    const method = (redirect.method || 'GET').toUpperCase() === 'POST' ? 'post' : 'get';
    actions.push(
      <form key="go" ref={formRef} method={method} action={redirect.url}>
        {Object.entries(redirect.fields || {}).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <Button type="submit" variant="primary" iconEnd="external-link">
          {text.goToBank}
        </Button>
      </form>
    );
  }
  if ((status === 'failed' || status === 'cancelled') && onRetry)
    actions.push(
      <Button key="retry" variant="primary" iconStart="rotate-ccw" onClick={onRetry}>
        {text.retry}
      </Button>
    );
  if ((status === 'failed' || status === 'cancelled') && onOtherMethod)
    actions.push(
      <Button key="other" variant="ghost" onClick={onOtherMethod}>
        {text.otherMethod}
      </Button>
    );
  if (status === 'pending' && onCheckAgain)
    actions.push(
      <Button key="check" variant="primary" iconStart="refresh-cw" onClick={onCheckAgain}>
        {text.checkAgain}
      </Button>
    );
  if ((status === 'pending' || status === 'failed') && supportHref)
    actions.push(
      <Button key="support" variant="ghost" iconStart="phone" href={supportHref}>
        {text.support}
      </Button>
    );

  const details: DetailListRow[] = [];
  if (amount) details.push({icon: 'banknote', label: text.amount, value: amount});
  if (orderNumber)
    details.push({icon: 'receipt', label: text.order, value: <bdi>{orderNumber}</bdi>});
  if (reference)
    details.push({icon: 'shield-check', label: text.reference, value: <bdi>{reference}</bdi>});

  return (
    <div
      {...rest}
      ref={mergedRef}
      className={`ag-payment-status ag-payment-status--${status} tw:component:flex tw:component:flex-col tw:component:gap-5 tw:component:w-full ${className}`.trim()}
      style={style}
      aria-busy={waiting || undefined}
    >
      <EmptyState
        icon={waiting ? <Spinner size={28} label={words.title} /> : look.icon}
        tone={look.tone}
        title={words.title}
        body={words.body.replace('{gateway}', gateway || text.bank)}
        headingLevel={headingLevel}
        actions={
          actions.length || children ? (
            <>
              {actions}
              {children}
            </>
          ) : null
        }
      />
      {details.length > 0 && (
        <DetailList
          className="ag-payment-status__details tw:component:self-center tw:component:w-full tw:component:max-w-[28rem]"
          rows={details}
        />
      )}
    </div>
  );
}
