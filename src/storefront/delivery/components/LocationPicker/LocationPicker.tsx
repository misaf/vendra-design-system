'use client';

import React from 'react';
import {Button} from '../../../../design-system/components/Button/Button.tsx';
import {Icon} from '../../../../design-system/components/Icon/Icon.tsx';
import {validLocation, pinLocation} from '../../../../design-system/utils/coordinates.js';
import {cx} from '../../../../design-system/utils/cx.js';
import {maps} from '../../../../design-system/utils/maps.js';

// A delivery pin: the pin stays at the map's centre, and wherever the map stops is the chosen point.
// Customers drag or tap the map, or press the arrow keys once it has focus, or use their own location.
// Leaflet comes from `loadLeaflet()` (the app decides how to load it) and is only created in the
// browser, so the component renders on the server. When it can't load, `onFail` lets the page offer
// a typed address instead.
import type {RootAttributes} from '../../../../design-system/utils/root-attributes.js';

import type {MapLibrary, MapTiles, TileMap} from '../../../../design-system/utils/maps.js';
import type {LatLng} from '../../../../design-system/utils/coordinates.js';
export interface LocationPickerProps extends Omit<
  RootAttributes<HTMLDivElement>,
  'onChange' | 'children'
> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The map's id; the label, status and error use `${id}-label`, `-status` and `-error`. */
  id: string;
  label: React.ReactNode;
  /** Under the map: how to place the pin, or where it is. */
  status?: React.ReactNode;
  /** Shown under the status and added to the map's description. */
  error?: React.ReactNode;
  /** The chosen point; null until one is chosen. A new value moves the map. */
  value?: LatLng | null;
  /** The point under the pin whenever the map stops, rounded to six decimals. */
  onChange: (location: LatLng) => void;
  /** Resolves with Leaflet (window.L or the leaflet module), loading it however the app does. */
  loadLeaflet: () => Promise<MapLibrary>;
  /** Map tiles: a Leaflet URL template, its attribution, and an optional maxZoom (default 19). */
  tiles: MapTiles;
  /** Where the map starts when nothing is chosen, [lat, lng]. */
  center: [number, number];
  /** Zoom with nothing chosen; default 13. */
  zoom?: number;
  /** Zoom on a chosen point; default 17. */
  pinZoom?: number;
  /** "Use my location" button text; no button without it. */
  locateLabel?: React.ReactNode;
  /** The browser couldn't give a location (refused, unavailable or timed out). */
  onLocateError?: () => void;
  /** The map is ready. */
  onReady?: () => void;
  /** Leaflet didn't load: offer a typed address instead. */
  onFail?: () => void;
  /** A shorter map (220px instead of 280px) with a smaller pin, for dialogs. */
  compact?: boolean;
  className?: string;
  style?: React.CSSProperties;
}

export function LocationPicker({
  id,
  label,
  status,
  error,
  value,
  onChange,
  loadLeaflet,
  tiles,
  center,
  zoom = 13,
  pinZoom = 17,
  locateLabel,
  onLocateError,
  onReady,
  onFail,
  compact = false,
  className,
  style,
  ref,
  ...rest
}: LocationPickerProps) {
  const box = React.useRef<HTMLDivElement>(null);
  const map = React.useRef<TileMap | null>(null);
  const [locating, setLocating] = React.useState(false);
  // The latest callbacks and value, for listeners Leaflet keeps from the first render.
  const latest = React.useRef({value, onChange, onReady, onFail});
  React.useLayoutEffect(() => {
    latest.current = {value, onChange, onReady, onFail};
  }, [value, onChange, onReady, onFail]);

  React.useEffect(() => {
    let alive = true,
      stopWatching: (() => void) | null = null;
    Promise.resolve()
      .then(() => loadLeaflet())
      .then(Leaflet => {
        if (!alive || !box.current) return;
        const at = latest.current.value;
        const pinned = validLocation(at);
        const {map: created, stop} = maps.create(Leaflet, box.current, {
          center: pinned ? [at.lat, at.lng] : center,
          zoom: pinned ? pinZoom : zoom,
          tiles
        });
        created.on('moveend', () => {
          if (!created.resizing) latest.current.onChange(pinLocation(created.getCenter()));
        });
        created.on('click', event => created.panTo(event.latlng));
        stopWatching = stop;
        map.current = created;
        latest.current.onReady?.();
      })
      .catch(() => {
        if (alive && latest.current.onFail) latest.current.onFail();
      });
    return () => {
      alive = false;
      if (stopWatching) stopWatching();
      if (map.current) map.current.remove();
      map.current = null;
    };
  }, []);

  // A point chosen elsewhere (a saved address, the customer's location) moves the map to it.
  React.useEffect(() => {
    const current = map.current;
    if (!current || !validLocation(value)) return;
    const here = pinLocation(current.getCenter());
    if (here.lat !== value.lat || here.lng !== value.lng)
      current.setView([value.lat, value.lng], pinZoom);
  }, [value && value.lat, value && value.lng]);

  const locate = () => {
    if (!navigator.geolocation) return onLocateError && onLocateError();
    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      position => {
        setLocating(false);
        const here = pinLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
        if (map.current) map.current.setView([here.lat, here.lng], pinZoom);
        else onChange(here);
      },
      () => {
        setLocating(false);
        onLocateError?.();
      },
      {enableHighAccuracy: true, timeout: 10000}
    );
  };

  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        'ag-location tw:component:flex tw:component:flex-col tw:component:gap-2 tw:component:font-body',
        compact && 'ag-location--compact',
        className
      )}
      style={style}
    >
      <span id={id + '-label'} className="ag-field__label">
        {label}
      </span>
      <div
        className={cx(
          'ag-map ag-location__map tw:component:relative tw:component:overflow-hidden tw:component:isolate',
          compact ? 'tw:component:[block-size:220px]' : 'tw:component:[block-size:280px]'
        )}
      >
        <div
          id={id}
          ref={box}
          dir="ltr"
          role="region"
          aria-labelledby={id + '-label'}
          aria-describedby={cx(id + '-status', error ? id + '-error' : undefined)}
          className="ag-map__canvas tw:component:absolute tw:component:inset-0"
        />
        <span className="ag-location__pin" aria-hidden="true">
          <Icon name="map-pin" size={compact ? 32 : 36} />
        </span>
      </div>
      <div className="ag-location__row tw:component:flex tw:component:items-start tw:component:justify-between tw:component:gap-3">
        <span
          id={id + '-status'}
          className="ag-field__hint tw:component:[padding-block-start:var(--space-2)]"
        >
          {status}
        </span>
        {locateLabel && (
          <Button variant="secondary" size="sm" onClick={locate} loading={locating}>
            {locateLabel}
          </Button>
        )}
      </div>
      {error && (
        <span id={id + '-error'} className="ag-field__hint ag-field__hint--error">
          {error}
        </span>
      )}
    </div>
  );
}
