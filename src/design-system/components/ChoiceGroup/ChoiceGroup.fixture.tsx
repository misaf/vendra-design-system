import React from 'react';
import {ChoiceGroup} from './ChoiceGroup.tsx';
import {ChoiceTile} from '../ChoiceTile/ChoiceTile.tsx';

export function Fixture() {
  const [slot, setSlot] = React.useState('morning');
  const [size, setSize] = React.useState<string | null>(null);
  const [groupTag, setGroupTag] = React.useState('');
  const slotRef = React.useRef<HTMLInputElement>(null);
  const groupRef = React.useRef<HTMLElement>(null);
  const sizeRef = React.useRef<HTMLInputElement>(null);
  const sizeGroupRef = React.useRef<HTMLElement>(null);
  return (
    <div>
      <form data-test="slot-form">
        <ChoiceGroup
          ref={groupRef}
          label="Delivery time"
          name="slot"
          columns={3}
          value={slot}
          onChange={setSlot}
          className="tw:gap-4"
        >
          <ChoiceTile
            ref={slotRef}
            value="morning"
            label="Morning"
            description="09:00–12:00"
            className="tw:px-6"
          />
          <ChoiceTile value="noon" label="Noon" disabled description="Closed" />
          <ChoiceTile value="evening" label="Evening" description="17:00–20:00" />
        </ChoiceGroup>
        <button
          type="button"
          onClick={() => {
            setGroupTag(groupRef.current?.tagName ?? '');
            slotRef.current?.focus();
          }}
        >
          Focus slot
        </button>
      </form>
      <ChoiceGroup
        ref={sizeGroupRef}
        id="sizes"
        legend="Bouquet size"
        hint="Pick one"
        error="Choose a size"
        minTileWidth={160}
        value={size}
        onChange={setSize}
        style={{maxWidth: 360}}
      >
        <ChoiceTile ref={sizeRef} value="small" label="Small" size="sm" />
        <ChoiceTile value="large" label="Large" size="md" />
      </ChoiceGroup>
      <button
        type="button"
        onClick={() => {
          setGroupTag(sizeGroupRef.current?.tagName ?? '');
          sizeRef.current?.focus();
        }}
      >
        Focus size
      </button>
      <output data-test="group-tag">{groupTag}</output>
      <output data-test="slot">{slot}</output>
    </div>
  );
}
