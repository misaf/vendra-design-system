'use client';

import React from 'react';
import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

export interface PaymentCardProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'children' | 'onCopy'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** Raw digits (Latin or Persian); grouped in 4s, always LTR */
  cardNumber: string;
  holder?: string;
  bank?: string;
  /** Pre-formatted amount, e.g. "۴٬۶۰۰٬۰۰۰ تومان" */
  amount?: string;
  labels?: {
    card?: string;
    holder?: string;
    bank?: string;
    amount?: string;
    copy?: string;
    copied?: string;
  };
  /** Called with the digits after copying */
  onCopy?: (digits: string) => void;
  className?: string;
}

import {Button} from '../../../../design-system/components/Button/Button.tsx';
import {useMessages} from '../../../../design-system/utils/messages.js';
import {messages} from './messages.ts';

const FA_DIGITS = '۰۱۲۳۴۵۶۷۸۹';

// Card-to-card transfer details: the card number in groups of four (always LTR) with a copy
// button, then holder, bank and amount. Persian digits in `cardNumber` are accepted.
export function PaymentCard({
  cardNumber = '',
  holder,
  bank,
  amount,
  labels,
  onCopy,
  className = '',
  ref,
  ...rest
}: PaymentCardProps) {
  const text = useMessages('PaymentCard', messages, labels);
  const digits = String(cardNumber)
    .replace(/[۰-۹]/g, digit => String(FA_DIGITS.indexOf(digit)))
    .replace(/\D/g, '');
  const grouped = digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  const [copied, setCopied] = React.useState(false);
  const resetTimer = React.useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  React.useEffect(() => () => clearTimeout(resetTimer.current), []);
  const copy = () => {
    const done = () => {
      setCopied(true);
      clearTimeout(resetTimer.current);
      resetTimer.current = setTimeout(() => setCopied(false), 2000);
      onCopy?.(digits);
    };
    const fallback = () => {
      const scratch = document.createElement('textarea');
      scratch.value = digits;
      scratch.style.position = 'fixed';
      scratch.style.opacity = '0';
      document.body.appendChild(scratch);
      scratch.select();
      let copiedText = false;
      try {
        copiedText = document.execCommand('copy');
      } catch {}
      scratch.remove();
      // Only confirm when the copy actually happened; otherwise the digits stay visible to copy by hand.
      if (copiedText) done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText)
      navigator.clipboard.writeText(digits).then(done, fallback);
    else fallback();
  };
  // [label, value, modifier class]
  const rows: [string, string | undefined, string?][] = [
    [text.holder, holder],
    [text.bank, bank],
    [text.amount, amount, 'amount']
  ];
  const visibleRows = rows.filter(([, value]) => value);
  return (
    <div
      {...rest}
      ref={ref}
      className={`ag-pay tw:component:relative tw:component:flex tw:component:flex-col tw:component:gap-4 tw:component:p-4h tw:component:rounded-md tw:component:bg-sunken tw:component:font-body tw:component:text-body ${className}`.trim()}
    >
      <div className="ag-pay__row tw:component:flex tw:component:flex-wrap tw:component:items-end tw:component:justify-between tw:component:gap-y-3 tw:component:gap-x-4">
        <div className="ag-pay__cardcol tw:component:min-w-0">
          <div className="ag-pay__k tw:component:text-xs tw:component:text-quiet tw:component:m-0 tw:component:mb-1">
            {text.card}
          </div>
          <div className="ag-pay__num" dir="ltr">
            {grouped}
          </div>
        </div>
        <Button variant="secondary" iconStart={copied ? 'check' : 'copy'} onClick={copy}>
          {copied ? text.copied : text.copy}
        </Button>
      </div>
      {visibleRows.length > 0 && (
        <dl className="ag-pay__meta tw:component:grid tw:component:[grid-template-columns:repeat(auto-fit,minmax(140px,1fr))] tw:component:gap-y-3 tw:component:gap-x-4h tw:component:m-0 tw:component:pt-4 tw:component:[border-top:var(--border-hair)_solid_var(--border-default)]">
          {visibleRows.map(([label, value, modifier]) => (
            <div key={label} className={modifier ? 'ag-pay__' + modifier : undefined}>
              <dt className="ag-pay__k tw:component:text-xs tw:component:text-quiet tw:component:m-0 tw:component:mb-1">
                {label}
              </dt>
              <dd className="tw:component:m-0 tw:component:text-base">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      <span role="status" className="ag-sr-only">
        {copied ? text.copied : ''}
      </span>
    </div>
  );
}
