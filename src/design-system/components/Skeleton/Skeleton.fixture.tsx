import React from 'react';
import {Skeleton} from './Skeleton.tsx';

export function Fixture() {
  const textRef = React.useRef<HTMLElement>(null);
  const cardRef = React.useRef<HTMLElement>(null);
  const circleRef = React.useRef<HTMLElement>(null);
  return (
    <div style={{display: 'grid', gap: 16, maxWidth: 320}}>
      <Skeleton ref={textRef} lines={3} className="lines" id="text-skeleton" data-test="text" />
      <Skeleton ref={circleRef} shape="circle" width={48} className="circle" aria-hidden={false} />
      <Skeleton ref={cardRef} shape="card" className="card" />
      <Skeleton shape="block" data-test="block" />
      <Skeleton shape="arch" width={80} data-test="arch" />
      <Skeleton shape="circle" width={60} height={40} data-test="ellipse" />
      <Skeleton
        shape="block"
        width="80%"
        height={20}
        radius={9}
        style={{height: 30}}
        data-test="custom"
      />
      <Skeleton shape="block" className="tw:w-[70px] tw:rounded-xs" data-test="override" />
      <Skeleton lines={0} height={12} radius="3px" data-test="single" />
      <button
        onClick={() => {
          textRef.current?.setAttribute('data-ref', 'ready');
          cardRef.current?.setAttribute('data-ref', 'ready');
          circleRef.current?.setAttribute('data-ref', 'ready');
        }}
      >
        Check skeleton refs
      </button>
    </div>
  );
}
