export interface MapTiles {
  /** Leaflet URL template, e.g. "https://tile.example.com/{z}/{x}/{y}.png". */
  url: string;
  attribution: string;
  /** Default 19. */
  maxZoom?: number;
}
type MapPoint = [number, number] | {lat: number; lng: number};

export interface TileMap {
  getCenter(): {lat: number; lng: number};
  getZoom(): number;
  invalidateSize(options: {pan: boolean}): void;
  setView(center: MapPoint, zoom: number, options?: {animate: boolean}): void;
  remove(): void;
}

export interface MapLibrary {
  map(
    element: HTMLElement,
    options: {center: [number, number]; zoom: number; scrollWheelZoom: boolean}
  ): TileMap;
  tileLayer(
    url: string,
    options: {maxZoom: number; attribution: string}
  ): {addTo(map: TileMap): unknown};
}

export interface Maps {
  /** A Leaflet map with the tiles, no wheel zoom, and a stable centre when its box resizes.
   * Call stop() before map.remove(). */
  create(
    Leaflet: MapLibrary,
    element: HTMLElement,
    options: {center: [number, number]; zoom: number; tiles: MapTiles}
  ): {map: TileMap; stop(): void};
}
/** Leaflet set-up shared by LocationPicker and PlacesMap. */
export declare const maps: Maps;
