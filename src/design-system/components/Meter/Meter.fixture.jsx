import React from 'react';
import {Meter} from './Meter.tsx';

export function Fixture() {
  return (
    <div style={{display: 'grid', gap: 16, maxWidth: 420}}>
      <Meter label="Free delivery" value={3800000} maxValue={5000000} valueLabel="3.8M of 5M" />
      <Meter label="Profile" value={3} maxValue={4} showValue />
      <Meter label="Reached" value={5} maxValue={5} done />
      <Meter aria-label="Below minimum" value={-5} minValue={10} maxValue={20} showValue={false} />
      <Meter aria-label="Above maximum" value={99} minValue={10} maxValue={20} />
      <Meter
        aria-label="Partial range"
        value={15}
        minValue={10}
        maxValue={20}
        className="partial"
        data-range="custom"
      />
      <span id="external-label">External target</span>
      <Meter
        aria-labelledby="external-label"
        label="Visible label"
        value={10}
        minValue={10}
        maxValue={10}
      />
    </div>
  );
}
