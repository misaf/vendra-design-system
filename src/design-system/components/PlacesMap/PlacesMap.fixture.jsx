import React from 'react';
import {loadLeaflet, TILES} from '../../../../e2e/fixtures/leaflet.js';
import {PlacesMap} from './PlacesMap.tsx';

export function Fixture({lang = 'en'}) {
  const [mounted, setMounted] = React.useState(true);
  const [updated, setUpdated] = React.useState(false);
  const [opened, setOpened] = React.useState('');
  return (
    <div style={{maxWidth: 520}}>
      <button onClick={() => setMounted(value => !value)}>Toggle map</button>
      <button onClick={() => setUpdated(true)}>Update places</button>
      {mounted && (
        <PlacesMap
          id="places"
          label="Saved addresses"
          loadLeaflet={loadLeaflet}
          tiles={TILES}
          center={[35.8327, 50.9654]}
          places={[
            {
              id: 'home',
              label: updated ? '<b>New home</b>' : lang === 'fa' ? 'خانه' : 'Home',
              title: 'Open Home',
              location: {lat: 35.8352, lng: 50.975},
              onSelect: () => setOpened(updated ? 'updated home' : 'home')
            },
            {
              id: 'office',
              label: lang === 'fa' ? 'دفتر' : 'Office',
              title: 'Open Office',
              location: {lat: 35.82, lng: 50.95},
              onSelect: () => setOpened('office')
            },
            {id: 'invalid', label: 'Invalid', title: 'Invalid', location: {lat: 91, lng: 0}},
            {id: 'unpinned', label: 'Unpinned', title: 'Unpinned', location: null}
          ]}
        />
      )}
      <output data-test="opened">{opened}</output>
    </div>
  );
}
