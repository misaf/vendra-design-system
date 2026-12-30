import React from 'react';
import {Spinner} from './Spinner.tsx';

export function Fixture() {
  const statusRef = React.useRef<HTMLSpanElement>(null);
  const decorativeRef = React.useRef<HTMLSpanElement>(null);
  return (
    <div style={{display: 'flex', gap: 16, flexWrap: 'wrap'}}>
      <Spinner
        ref={statusRef}
        id="status-spinner"
        data-test="status-spinner"
        className="tw:align-top"
        style={{marginInlineStart: 3}}
      />
      <Spinner label="Loading delivery times" size={28} />
      <Spinner
        ref={decorativeRef}
        decorative
        id="decorative-spinner"
        className="decorative tw:border-[3px]"
        aria-hidden={false}
        style={{width: 24, height: 22}}
      />
      <button
        onClick={() => {
          statusRef.current?.setAttribute('data-ref', 'ready');
          decorativeRef.current?.setAttribute('data-ref', 'ready');
        }}
      >
        Check spinner refs <Spinner decorative data-test="button-spinner" />
      </button>
    </div>
  );
}
