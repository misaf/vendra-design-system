import React from 'react';
import {Button} from '../Button/Button.tsx';
import {EmptyState} from './EmptyState.tsx';

export function Fixture() {
  return (
    <div>
      <EmptyState
        icon="heart"
        tone="accent"
        eyebrow="Saved"
        title="Nothing saved"
        titleAccent="yet"
        body="Tap the heart on a design to keep it here."
        actions={<Button href="#shop">Browse the shop</Button>}
        headingLevel={1}
      />
      <EmptyState className="no-icon" title="Try again later" />
      <EmptyState
        title="No results"
        headingLevel={3}
        icon={<span data-test="custom-icon">404</span>}
      />
    </div>
  );
}
