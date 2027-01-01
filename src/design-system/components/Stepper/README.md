# Stepper

Checkout progress: numbered 26px dots — done = ink + check, current = ink + number, upcoming = outline. Wraps on mobile. Done steps with `onStepClick` are React Aria buttons.

```tsx
<Stepper
  label="Checkout"
  steps={[{label: 'Bag'}, {label: 'Delivery'}, {label: 'Payment'}]}
  current={1}
  onStepClick={go}
  formatNumber={n => n.toLocaleString('fa-IR')}
/>
```

On phones use `compact`: circles only (labels stay for screen readers) plus an aria-hidden caption row. Circles keep a 44px target.

```tsx
<Stepper
  compact
  label="پرداخت"
  steps={[{label: 'سبد'}, {label: 'زمان و کارت'}, {label: 'تأیید'}]}
  current={1}
  formatNumber={n => n.toLocaleString('fa-IR')}
  captionFormat={(n, t, l) => `مرحله ${n} از ${t} · ${l}`}
/>
```

## Usage

**Use when:** Checkout progress (Delivery → Details → Payment).

**Don’t use when:** Don’t use for order delivery status (OrderTimeline) or more than five steps.

`StepperStep` and `StepperProps` are exported from the design system. The native ref points to the ordered list in regular mode or the wrapper in compact mode.
