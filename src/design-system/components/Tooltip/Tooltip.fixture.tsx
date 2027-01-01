import React from 'react';
import {IconButton} from '../IconButton/IconButton.tsx';
import {Tooltip} from './Tooltip.tsx';

export function Fixture() {
  return (
    <div>
      <Tooltip content="Save to favourites">
        <IconButton icon="heart" label="Save" variant="secondary" />
      </Tooltip>{' '}
      <button type="button">After</button>
      <Tooltip content="Native help" placement="bottom">
        <button type="button">Native</button>
      </Tooltip>
      <Tooltip content="Cancelled help" onPointerUp={event => event.preventDefault()}>
        <button type="button">Cancelled</button>
      </Tooltip>
    </div>
  );
}
