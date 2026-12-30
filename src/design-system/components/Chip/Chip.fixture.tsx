import React from 'react';
import {ActionChip, Chip} from './Chip.tsx';

export function Fixture() {
  const [picked, setPicked] = React.useState('Dried');
  const ref = React.useRef<HTMLButtonElement>(null);
  const [clicks, setClicks] = React.useState(0);
  return (
    <div>
      <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
        {['Fresh', 'Dried', 'Wild'].map(name => (
          <Chip key={name} selected={picked === name} onClick={() => setPicked(name)}>
            {name}
          </Chip>
        ))}
        <Chip disabled onClick={() => setClicks(count => count + 1)}>
          Seasonal
        </Chip>
        <Chip
          ref={ref}
          id="custom-chip"
          data-test="custom-chip"
          className="tw:px-2"
          style={{marginInlineStart: 3}}
          onClick={() => setClicks(count => count + 1)}
        >
          Custom
        </Chip>
        <ActionChip onPress={() => setClicks(count => count + 1)}>Remove example</ActionChip>
      </div>
      <button onClick={() => ref.current?.focus()}>Focus custom</button>
      <span data-test="clicks">{clicks}</span>
    </div>
  );
}
