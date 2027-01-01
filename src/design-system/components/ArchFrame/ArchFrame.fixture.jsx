import React from 'react';
import {ArchFrame} from './ArchFrame.tsx';

export function Fixture() {
  return (
    <div style={{display: 'grid', gridTemplateColumns: 'repeat(3, 160px)', gap: 16}}>
      <ArchFrame src="/assets/placeholder.svg" alt="Lavender Whisper" className="photo" />
      <ArchFrame alt="Bouquet photo" placeholderLabel="photo" className="placeholder" />
      <ArchFrame shape="circle" ratio="4/3" className="circle" />
      <ArchFrame shape="soft" tone="product" ring ratio="1/1" className="soft" />
      <div style={{height: 180}}>
        <ArchFrame ratio="fill" minHeight={120} className="fill" />
      </div>
      <ArchFrame size="thumb" placeholderLabel="Hidden label" alt="Thumbnail" className="thumb" />
      <ArchFrame placeholder={false} className="no-placeholder" style={{aspectRatio: '2 / 1'}} />
      <ArchFrame
        src="/assets/placeholder.svg"
        objectPosition="50% 30%"
        zoomOnHover
        className="zoom"
      />
    </div>
  );
}
