import React from 'react';
import {SectionHeader} from './SectionHeader.tsx';

export function Fixture() {
  const [index, setIndex] = React.useState(0);
  const [single, setSingle] = React.useState(0);
  return (
    <div style={{display: 'grid', gap: 24}}>
      <SectionHeader level="h1" eyebrow="This week" title="New" accent="arrivals" />
      <SectionHeader
        title="Occasions"
        onPrev={() => setIndex(index - 1)}
        onNext={() => setIndex(index + 1)}
        canPrev={index > 0}
        canNext={index < 2}
        action={<a href="#all">See all</a>}
      />
      <output data-test="index">{index}</output>
      <SectionHeader
        level="h3"
        title="More designs"
        id="more-designs"
        data-test="single-arrow"
        onNext={() => setSingle(single + 1)}
        prevLabel="Back one"
        nextLabel="Forward one"
      />
      <output data-test="single-index">{single}</output>
    </div>
  );
}
