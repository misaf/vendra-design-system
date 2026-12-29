import React, {useState} from 'react';
import {Input} from '../../../design-system/components/Input/Input.tsx';
import {LocationPicker} from '../../../design-system/components/LocationPicker/LocationPicker.jsx';
import {vfLoadLeaflet} from '../../../platform/browser/integrations/leaflet.js';
import {VF_STORE} from '../../store/store-config.js';
import {vfLocationFromInput} from '../location.js';

export function DeliveryPin({copy, location, onChange}) {
  const [point, setPoint] = useState({
    lat: location ? String(location.lat) : '',
    lng: location ? String(location.lng) : ''
  });

  function update(next) {
    setPoint(next);
    onChange(vfLocationFromInput(next));
  }

  return (
    <>
      <LocationPicker
        id="delivery-pin"
        label={copy.pin}
        status={copy.map}
        value={location}
        onChange={next => update({lat: String(next.lat), lng: String(next.lng)})}
        loadLeaflet={/** @type {any} */ (vfLoadLeaflet)}
        center={[0, 0]}
        zoom={2}
        tiles={{url: VF_STORE.map.tiles, attribution: VF_STORE.map.attribution}}
        locateLabel={copy.locate}
      />
      <div className="tw:flex tw:flex-wrap tw:gap-2">
        <Input
          dir="ltr"
          label={copy.lat}
          inputMode="decimal"
          value={point.lat}
          onChange={lat => update({...point, lat})}
          required
        />
        <Input
          dir="ltr"
          label={copy.lng}
          inputMode="decimal"
          value={point.lng}
          onChange={lng => update({...point, lng})}
          required
        />
      </div>
    </>
  );
}
