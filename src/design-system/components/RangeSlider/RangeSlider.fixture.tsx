import React from 'react';
import {RangeSlider} from './RangeSlider.tsx';

export function Fixture() {
  const [price, setPrice] = React.useState<[number, number]>([20, 80]);
  const [renamed, setRenamed] = React.useState(false);
  const singleRef = React.useRef<HTMLDivElement>(null);
  const [single, setSingle] = React.useState(3);
  return (
    <div>
      <RangeSlider
        min={0}
        max={100}
        step={10}
        value={price}
        onChange={next => {
          if (Array.isArray(next)) setPrice(next);
        }}
        formatValue={value => value + ' Toman'}
        labels={{min: 'Min price', max: 'Max price'}}
        label="Price"
      />
      <span data-test="range">{price.join('-')}</span>
      <label>
        <input
          type="checkbox"
          checked={renamed}
          onChange={event => setRenamed(event.target.checked)}
        />{' '}
        Rename external label
      </label>
      <span id="external-kind">{renamed ? 'Updated' : 'Delivery'}</span>{' '}
      <span id="external-price">price</span>
      <RangeSlider
        labelledBy="external-kind external-price"
        defaultValue={[20, 80]}
        labels={{min: 'Low', max: 'High'}}
      />
      <span id="external-single">Quantity</span>
      <RangeSlider labelledBy="external-single" range={false} defaultValue={3} />
      <RangeSlider
        ref={singleRef}
        label="Controlled quantity"
        range={false}
        value={single}
        min={1}
        max={5}
        onChange={next => {
          if (typeof next === 'number') setSingle(next);
        }}
        showValues={false}
        data-test="single"
        className="consumer-range"
      />
      <output data-test="single-value">{single}</output>
      <button onClick={() => setSingle(3)}>Reset single</button>
      <button onClick={() => singleRef.current?.querySelector('input')?.focus()}>
        Focus single
      </button>
    </div>
  );
}
