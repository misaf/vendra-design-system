import React from 'react';
import {Stepper} from './Stepper.tsx';

const STEPS = [{label: 'Bag'}, {label: 'Delivery'}, {label: 'Payment'}];

export function Fixture({lang}: {lang?: string}) {
  const [current, setCurrent] = React.useState(2);
  const [compactCurrent, setCompactCurrent] = React.useState(1);
  const persian = (number: number) =>
    String(number).replace(/\d/g, digit => '۰۱۲۳۴۵۶۷۸۹'[Number(digit)]);
  return (
    <div style={{display: 'grid', gap: 24}}>
      <Stepper
        label="Checkout"
        steps={STEPS}
        current={current}
        onStepClick={setCurrent}
        doneLabel="done"
        formatNumber={lang === 'fa' ? persian : undefined}
      />
      <Stepper
        label="Checkout, compact"
        steps={STEPS}
        current={compactCurrent}
        onStepClick={setCompactCurrent}
        doneLabel="done"
        compact
      />
      <Stepper
        label="Localized checkout"
        steps={[{label: 'Bag'}, {label: 'Delivery', number: '۲'}]}
        current={1}
        compact
        formatNumber={persian}
        captionFormat={(number, total, label) => (
          <strong>
            {number}/{total} · {label}
          </strong>
        )}
      />
      <output data-test="current">{current}</output>
    </div>
  );
}
