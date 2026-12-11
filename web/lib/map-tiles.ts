/**
 * Basemap tile sources for every Leaflet map in the app, so the provider
 * changes in one place.
 *
 * `MAP_TILES` is OpenStreetMap's public tile server: a stopgap, because
 * CARTO's keyless basemaps now serve an "API key required" tile. Its usage
 * policy does not allow production traffic, so swap in a keyed provider
 * before launch.
 */

export interface MapTileSource {
  /** Leaflet URL template: `{s}`, `{z}`, `{x}`, `{y}`. */
  url: string;
  /** HTML, shown in the map's attribution control. Required by the provider. */
  attribution: string;
  maxZoom: number;
}

export const MAP_TILES: MapTileSource = {
  url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
  attribution:
    '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  maxZoom: 19,
};

/** Aerial imagery for the satellite toggle. */
export const SATELLITE_TILES: MapTileSource = {
  url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
  attribution: 'Tiles &copy; Esri. Source: Esri, Maxar, Earthstar Geographics',
  maxZoom: 19,
};
