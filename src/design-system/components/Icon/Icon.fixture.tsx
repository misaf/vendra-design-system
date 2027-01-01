import React from 'react';
import {Icon} from './Icon.tsx';

export function Fixture() {
  return (
    <div style={{display: 'flex', gap: 8}}>
      <Icon name="flower-2" data-test="decorative" />
      <Icon name="heart" label="Saved" size={28} color="rgb(200, 64, 95)" />
      <Icon name="arrow-right" data-test="arrow" />
      <Icon name="arrow-right" flipRtl={false} data-test="fixed" />
      <div data-density="tv">
        <Icon name="heart" data-test="scaled" />
        <Icon name="heart" size="12px" data-test="css-size" />
        <Icon
          name="heart"
          style={{width: 16, display: 'block', flex: 'auto'}}
          data-test="override"
        />
      </div>
      <Icon name="toString" data-test="unknown" />
      <Icon name="toString" data-test="unknown-again" />
    </div>
  );
}
