import React from 'react';
import {Badge} from './Badge.tsx';

export function Fixture() {
  const ref = React.useRef<HTMLSpanElement>(null);
  return (
    <div style={{display: 'flex', gap: 8, flexWrap: 'wrap'}}>
      <Badge data-test="neutral">New</Badge>
      <Badge tone="accent" data-test="accent">
        Featured
      </Badge>
      <Badge tone="success" data-test="success">
        Available
      </Badge>
      <Badge tone="warning" data-test="warning">
        Limited
      </Badge>
      <Badge tone="info" data-test="info">
        Upcoming
      </Badge>
      <Badge tone="danger" data-test="danger">
        Sold out
      </Badge>
      <Badge tone="solid" data-test="solid">
        Gift
      </Badge>
      <Badge
        ref={ref}
        id="custom-badge"
        data-test="custom"
        className="tw:px-4"
        style={{marginInlineStart: 3}}
        aria-describedby="badge-description"
      >
        Custom
      </Badge>
      <span id="badge-description">Example status</span>
      <button onClick={() => ref.current?.setAttribute('data-ref', 'ready')}>
        Check badge ref
      </button>
    </div>
  );
}
