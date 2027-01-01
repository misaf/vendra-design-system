import type {LatLng} from './coordinates.js';

export interface MapTiles {
  /** Leaflet URL template, e.g. "https://tile.example.com/{z}/{x}/{y}.png". */
  url: string;
  attribution: string;
  /** Default 19. */
  maxZoom?: number;
}
type MapPoint = [number, number] | LatLng;

/** Browser map operations used by the shared resize helper and delivery picker. */
export interface TileMap {
  resizing?: boolean;
  getCenter(): LatLng;
  getZoom(): number;
  invalidateSize(options: {pan: boolean}): unknown;
  setView(center: MapPoint, zoom: number, options?: {animate: boolean}): unknown;
  fitBounds(
    points: [number, number][],
    options: {padding: [number, number]; maxZoom: number}
  ): unknown;
  panTo(point: LatLng): unknown;
  on(event: 'moveend', callback: () => void): unknown;
  on(event: 'click', callback: (event: {latlng: LatLng}) => void): unknown;
  remove(): unknown;
}

export interface MapLibrary {
  map(
    element: HTMLElement,
    options: {center: [number, number]; zoom: number; scrollWheelZoom: boolean}
  ): TileMap;
  tileLayer(
    url: string,
    options: {maxZoom: number; attribution: string}
  ): {addTo(map: TileMap | PlaceLayer): unknown};
}

export interface PlaceMarker {
  getTooltip(): {update(): unknown} | undefined;
  bindTooltip(
    content: HTMLElement,
    options: {permanent: boolean; direction: 'top'; offset: [number, number]; className: string}
  ): PlaceMarker;
  on(event: 'click', callback: () => void): PlaceMarker;
  on(event: 'keydown', callback: (event: {originalEvent: KeyboardEvent}) => void): PlaceMarker;
  addTo(layer: TileMap | PlaceLayer): PlaceMarker;
}
export interface PlaceLayer {
  addTo(map: TileMap | PlaceLayer): PlaceLayer;
  clearLayers(): unknown;
}

export interface PlacesMapLibrary<Icon> extends MapLibrary {
  layerGroup(): PlaceLayer;
  divIcon(options: {
    className: string;
    html: string;
    iconSize: [number, number];
    iconAnchor: [number, number];
  }): Icon;
  marker(
    point: [number, number],
    options: {icon: Icon; title?: string; keyboard?: boolean}
  ): PlaceMarker;
}

export interface Maps {
  /** Call stop() before map.remove(). */
  create(
    Leaflet: MapLibrary,
    element: HTMLElement,
    options: {center: [number, number]; zoom: number; tiles: MapTiles}
  ): {map: TileMap; stop(): void};
}
export declare const maps: Maps;
