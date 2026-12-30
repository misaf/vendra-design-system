import React from 'react';
import {QuantityInput} from './QuantityInput.tsx';

export function Fixture() {
  const [quantity, setQuantity] = React.useState(2);
  const inputRef = React.useRef<HTMLInputElement>(null);
  return (
    <div>
      <QuantityInput
        value={quantity}
        min={1}
        max={3}
        onChange={setQuantity}
        labels={{decrease: 'Fewer', increase: 'More', value: 'Quantity'}}
      />
      <QuantityInput defaultValue={1} disabled />
      <QuantityInput
        ref={inputRef}
        defaultValue={2}
        min={1}
        max={4}
        size="sm"
        aria-label="Independent quantity"
        labels={{decrease: 'Decrease independent', increase: 'Increase independent'}}
        data-test="independent"
        className="consumer-quantity"
      />
      <button onClick={() => inputRef.current?.focus()}>Focus independent</button>
      <button onClick={() => setQuantity(1)}>Reset controlled</button>
      <output data-test="quantity">{quantity}</output>
    </div>
  );
}
