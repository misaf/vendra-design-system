import React from 'react';
import {Radio} from '../Radio/Radio.tsx';
import {RadioGroup} from './RadioGroup.tsx';

export function Fixture() {
  const [pay, setPay] = React.useState('card');
  const [unselected, setUnselected] = React.useState<string | null>(null);
  const [groupTag, setGroupTag] = React.useState('');
  const radioRef = React.useRef<HTMLInputElement>(null);
  const groupRef = React.useRef<HTMLElement>(null);
  return (
    <div>
      <form data-test="payment-form">
        <RadioGroup
          ref={groupRef}
          legend="Payment"
          name="pay"
          value={pay}
          onChange={setPay}
          className="tw:gap-4"
        >
          <Radio ref={radioRef} value="card" label="Card" description="Transfer" />
          <Radio value="cod" label="Cash" disabled />
          <Radio value="wa" label="WhatsApp" />
        </RadioGroup>
        <button
          type="button"
          onClick={() => {
            setGroupTag(groupRef.current?.tagName ?? '');
            radioRef.current?.focus();
          }}
        >
          Focus card
        </button>
        <output data-test="group-ref">{groupTag}</output>
      </form>
      <RadioGroup legend="Gift wrap" hint="Free with every order" error="Choose one" required>
        <Radio value="paper" label="Paper" />
        <Radio value="box" label="Box" />
      </RadioGroup>
      <RadioGroup label="Unselected" value={unselected} onChange={setUnselected}>
        <Radio value="one" label="One" />
        <Radio value="two" label="Two" />
      </RadioGroup>
      <RadioGroup label="Locked" disabled defaultValue="locked">
        <Radio value="locked" label="Locked item" />
      </RadioGroup>
      <output data-test="pay">{pay}</output>
    </div>
  );
}
