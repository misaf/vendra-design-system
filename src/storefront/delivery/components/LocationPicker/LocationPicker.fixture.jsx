import React from 'react';
import {loadLeaflet, TILES} from '../../../../../e2e/fixtures/leaflet.js';
import {LocationPicker} from './LocationPicker.tsx';

export function Fixture() {
  const [location, setLocation] = React.useState(null);
  const [compact, setCompact] = React.useState(false);
  const [failed, setFailed] = React.useState(false);
  const [ready, setReady] = React.useState(false);
  const [failure, setFailure] = React.useState(false);
  return (
    <div style={{maxWidth: 520}}>
      <button onClick={() => setCompact(value => !value)}>Resize map</button>
      <button onClick={() => setLocation({lat: 35.82, lng: 50.95})}>Choose saved point</button>
      <button
        onClick={() => {
          setReady(false);
          setFailure(true);
        }}
      >
        Fail map
      </button>
      <LocationPicker
        key={String(failure)}
        compact={compact}
        locateLabel="Use my location"
        onLocateError={() => setFailed(true)}
        onReady={() => setReady(true)}
        onFail={() => setFailed(true)}
        id="pin"
        label="Delivery pin"
        status={location ? 'Pinned' : 'Move the map to put the pin on the door'}
        error={location ? undefined : 'Pin the address to continue'}
        value={location}
        onChange={setLocation}
        loadLeaflet={failure ? () => Promise.reject(new Error('unavailable')) : loadLeaflet}
        tiles={TILES}
        center={[35.8327, 50.9654]}
      />
      <output data-test="ready">{ready ? 'Ready' : 'Pending'}</output>
      <output data-test="failure">{failed ? 'Unavailable' : ''}</output>
      <output data-test="location">
        {location ? location.lat.toFixed(4) + ',' + location.lng.toFixed(4) : ''}
      </output>
    </div>
  );
}
