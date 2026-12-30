import React from 'react';
import {Card} from './Card.tsx';

export function Fixture() {
  const ref = React.useRef<HTMLDivElement>(null);
  return (
    <div style={{display: 'grid', gap: 16}}>
      <Card data-test="default">Delivery to Karaj</Card>
      <Card variant="sunken" padding="1rem" data-test="sunken">
        Same day before 18:00
      </Card>
      <Card variant="raised" padding={8} role="region" aria-label="Summary" data-test="raised">
        Raised
      </Card>
      <Card
        ref={ref}
        id="custom-card"
        data-test="custom"
        className="tw:rounded-sm"
        padding={32}
        style={{padding: 12}}
        aria-describedby="card-description"
      >
        Custom card
      </Card>
      <span id="card-description">Card description</span>
      <button onClick={() => ref.current?.setAttribute('data-ref', 'ready')}>Check card ref</button>
    </div>
  );
}
