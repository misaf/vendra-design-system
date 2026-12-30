import React from 'react';
import {Select} from './Select.tsx';
import {VendraProvider} from '../VendraProvider/VendraProvider.jsx';

export function Fixture() {
  const [city, setCity] = React.useState('');
  const [zone, setZone] = React.useState('north');
  const ref = React.useRef<HTMLButtonElement>(null);
  return (
    <div>
      <form data-test="select-form">
        <Select
          id="city"
          ref={ref}
          label="City"
          hint="Choose a delivery city"
          placeholder="Choose a city"
          name="city"
          autoComplete="address-level2"
          required
          value={city}
          onChange={setCity}
          options={['Karaj', 'Tehran', {value: 'qom', label: 'Qom', disabled: true}, 'Shiraz']}
          className="tw:gap-4"
          style={{maxWidth: 360}}
        />
        <VendraProvider density="tv">
          <div data-density="tv">
            <Select
              id="zone"
              label="Delivery zone"
              defaultValue="north"
              name="zone"
              onChange={setZone}
              options={[
                {value: 'north', label: 'North'},
                {value: 'south', label: 'South'}
              ]}
            />
          </div>
        </VendraProvider>
        <Select
          id="external"
          label="External error"
          aria-invalid="true"
          aria-describedby="outside-error"
          options={['Morning', 'Evening']}
        />
        <span id="outside-error">Choose a time</span>
        <Select id="disabled" label="Unavailable" disabled options={['Today']} />
        <button type="button" onClick={() => ref.current?.focus()}>
          Focus city
        </button>
      </form>
      <output data-test="city">{city}</output>
      <output data-test="zone">{zone}</output>
    </div>
  );
}
