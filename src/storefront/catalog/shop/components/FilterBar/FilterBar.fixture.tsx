import React from 'react';
import {FilterBar} from './FilterBar.tsx';

import {VendraProvider} from '../../../../../design-system/components/VendraProvider/VendraProvider.jsx';
import type {AnalyticsEvent} from '../../../../../design-system/utils/analytics.js';

const FILTERS: [string, string][] = [
  ['occasion', 'Anniversary'],
  ['price', 'Under 3M'],
  ['stock', 'In stock only']
];

export function Fixture() {
  const [filterIds, setFilterIds] = React.useState(FILTERS.map(([id]) => id));
  const ref = React.useRef<HTMLDivElement>(null);
  const [refId, setRefId] = React.useState('');
  const [events, setEvents] = React.useState<AnalyticsEvent[]>([]);
  return (
    <div>
      <VendraProvider onEvent={event => setEvents(previous => [...previous, event])}>
        <FilterBar
          ref={ref}
          id="filters-example"
          data-test="filters-root"
          className="tw:gap-4"
          style={{maxWidth: 420}}
          filters={FILTERS.filter(([id]) => filterIds.includes(id)).map(([id, label]) => ({
            id,
            label,
            onRemove: () => setFilterIds(ids => ids.filter(other => other !== id))
          }))}
          onClearAll={() => setFilterIds([])}
        />
      </VendraProvider>
      <output data-test="events">{JSON.stringify(events)}</output>
      <button type="button" onClick={() => setRefId(ref.current?.id ?? '')}>
        Read filter ref
      </button>
      <output data-test="ref">{refId}</output>
      <FilterBar filters={[{label: 'Roses', onRemove() {}}]} label="Flowers" />
    </div>
  );
}
