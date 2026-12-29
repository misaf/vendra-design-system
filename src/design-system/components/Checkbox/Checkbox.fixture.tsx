import React from 'react';
import {Checkbox} from './Checkbox.tsx';

export function Fixture() {
  const [agreed, setAgreed] = React.useState(false);
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <div style={{display: 'grid', gap: 12}}>
      <form data-test="selection-form">
        <Checkbox
          ref={ref}
          name="card"
          value={7}
          label="Add a card"
          checked={agreed}
          onChange={setAgreed}
          className="tw:gap-4"
        />
        <button type="button" onClick={() => ref.current?.focus()}>
          Focus card
        </button>
      </form>
      <Checkbox
        id="terms"
        label="I accept the terms"
        required
        error="Accept the terms to continue"
      />
      <Checkbox label="Gift wrap" hint="Free" defaultChecked disabled />
      <output data-test="agreed">{String(agreed)}</output>
    </div>
  );
}
