'use client';

import type {TileMap, PlacesMapLibrary, PlaceLayer, PlaceMarker} from '../../utils/maps.js';
import React from 'react';
import {validLocation} from '../../utils/coordinates.js';
import {cx} from '../../utils/cx.js';
import {maps} from '../../utils/maps.js';

// A map of places to look at, not to choose: the studio on the contact page, saved addresses in the
// account. Each place has a labelled marker that opens it (onSelect) with a pointer or with Enter and
// Space; the view fits every place. Leaflet comes from `loadLeaflet()` and is only created in the
// browser, so the component renders on the server.
import type {RootAttributes} from '../../utils/root-attributes.js';

import type {LatLng} from '../../utils/coordinates.js';
import type {MapTiles} from '../../utils/maps.js';
export interface Place {
  id: string;
  /** Shown above the marker, e.g. "Home" or the store name. */
  label: string;
  /** The marker's accessible name and tooltip, e.g. "Edit Home" or "Directions to the studio". */
  title: string;
  /** Places without a valid location are left off the map. */
  location: LatLng | null;
  /** Runs on a click, Enter or Space on the marker. */
  onSelect?: () => void;
}
export interface PlacesMapProps<Icon> extends Omit<RootAttributes<HTMLDivElement>, 'children'> {
  /** The outer element. */
  ref?: React.Ref<HTMLDivElement>;
  /** The map's id. */
  id: string;
  /** The map region's accessible name. */
  label: string;
  places: Place[];
  /** Resolves with Leaflet (window.L or the leaflet module), loading it however the app does. */
  loadLeaflet: () => Promise<PlacesMapLibrary<Icon>>;
  tiles: MapTiles;
  /** Where the map starts before the places fit it, [lat, lng]. */
  center: [number, number];
  /** Default 13. */
  zoom?: number;
  /** Map height: px or any CSS length; default 280. */
  height?: number | string;
  /** Leaflet didn't load: hide the map. */
  onFail?: () => void;
  className?: string;
  style?: React.CSSProperties;
}

function isPinned(place: Place): place is Place & {location: LatLng} {
  return validLocation(place.location);
}

export function PlacesMap<Icon>({
  id,
  label,
  places = [],
  loadLeaflet,
  tiles,
  center,
  zoom = 13,
  height = 280,
  onFail,
  className,
  style,
  ref,
  ...rest
}: PlacesMapProps<Icon>) {
  const box = React.useRef<HTMLDivElement>(null);
  const view = React.useRef<{
    Leaflet: PlacesMapLibrary<Icon>;
    map: TileMap;
    stop: () => void;
    layer: PlaceLayer;
    markers: PlaceMarker[];
  } | null>(null);
  // The latest places, for marker listeners Leaflet keeps from an earlier render.
  const latest = React.useRef(places);
  React.useLayoutEffect(() => {
    latest.current = places;
  }, [places]);
  const pinned = places.filter(isPinned);
  const key = JSON.stringify(
    pinned.map(place => [place.id, place.label, place.title, place.location])
  );

  const updateLabels = () => {
    view.current?.markers.forEach(marker => marker.getTooltip()?.update());
  };

  const draw = () => {
    const current = view.current;
    if (!current) return;
    const {Leaflet, map, layer} = current;
    layer.clearLayers();
    current.markers = [];
    const shown = latest.current.filter(isPinned);
    shown.forEach(place => {
      const select = () => {
        const now = latest.current.find(item => item.id === place.id);
        now?.onSelect?.();
      };
      const icon = Leaflet.divIcon({
        className: 'ag-place-marker',
        html: '<span class="ag-place-marker__dot"></span>',
        iconSize: [24, 24],
        iconAnchor: [12, 12]
      });
      const label = document.createElement('span');
      label.textContent = place.label;
      const marker = Leaflet.marker([place.location.lat, place.location.lng], {
        icon,
        title: place.title,
        keyboard: true
      })
        .bindTooltip(label, {
          permanent: true,
          direction: 'top',
          offset: [0, -12],
          className: 'ag-place-label'
        })
        .on('click', select)
        // Leaflet gives markers role="button" but only clicks them with a pointer.
        .on('keydown', event => {
          if (event.originalEvent.key !== 'Enter' && event.originalEvent.key !== ' ') return;
          event.originalEvent.preventDefault();
          select();
        })
        .addTo(layer);
      current.markers.push(marker);
    });
    if (shown.length > 1)
      map.fitBounds(
        shown.map(place => [place.location.lat, place.location.lng]),
        {padding: [48, 48], maxZoom: 15}
      );
    else if (shown.length) map.setView([shown[0].location.lat, shown[0].location.lng], 15);
    // A permanent label is centred on its pin by its width when it opens; centre it again once the
    // web font has arrived and changed that width.
    document.fonts?.ready.then(updateLabels);
  };

  React.useEffect(() => {
    let alive = true;
    // Resizing or loading another font can change label widths after the initial ready promise.
    const fonts = document.fonts;
    fonts?.addEventListener('loadingdone', updateLabels);
    Promise.resolve()
      .then(() => loadLeaflet())
      .then(Leaflet => {
        if (!alive || !box.current) return;
        const {map, stop} = maps.create(Leaflet, box.current, {center, zoom, tiles});
        view.current = {Leaflet, map, stop, layer: Leaflet.layerGroup().addTo(map), markers: []};
        draw();
      })
      .catch(() => {
        if (alive && onFail) onFail();
      });
    return () => {
      alive = false;
      fonts?.removeEventListener('loadingdone', updateLabels);
      if (view.current) {
        view.current.stop();
        view.current.map.remove();
      }
      view.current = null;
    };
  }, []);

  // New, moved or renamed places redraw the markers.
  React.useEffect(draw, [key]);

  return (
    <div
      {...rest}
      ref={ref}
      className={cx(
        'ag-map tw:component:relative tw:component:overflow-hidden tw:component:isolate',
        className
      )}
      style={{blockSize: typeof height === 'number' ? height + 'px' : height, ...style}}
    >
      <div
        id={id}
        ref={box}
        dir="ltr"
        role="region"
        aria-label={label}
        className="ag-map__canvas tw:component:absolute tw:component:inset-0"
      />
    </div>
  );
}
