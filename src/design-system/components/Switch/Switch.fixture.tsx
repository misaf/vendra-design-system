import React from 'react';
import {Switch} from './Switch.tsx';

export function Fixture() {
  const [on, setOn] = React.useState(false);
  const ref = React.useRef<HTMLInputElement>(null);
  return (
    <div style={{display: 'grid', gap: 12}}>
      <form data-test="switch-form" style={{display: 'grid', gap: 12}}>
        <Switch
          ref={ref}
          label="In stock only"
          checked={on}
          onChange={setOn}
          name="stock"
          value={1}
          className="tw:gap-4"
          style={{maxWidth: 320}}
        />
        <Switch label="SMS reminders" defaultChecked disabled name="sms" value="yes" />
        <Switch aria-label="News" defaultChecked name="news" value="yes" />
        <button type="button" onClick={() => ref.current?.focus()}>
          Focus switch
        </button>
      </form>
      <div data-density="tv">
        <Switch label="TV toggle" />
      </div>
      <output data-test="on">{String(on)}</output>
    </div>
  );
}
