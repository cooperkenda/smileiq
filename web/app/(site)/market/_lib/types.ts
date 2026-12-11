/**
 * Market map data model. One "market" is a metro area's worth of small
 * census areas (the finest geography with a published population) plus every
 * known dental clinic location inside it.
 *
 * Country-agnostic on purpose: in Canada an area is a Statistics Canada
 * dissemination area, in the US it would be a Census block group. Only `id`
 * and `csd` change meaning.
 */

/** Properties of one small census area (a feature in areas.geojson). */
export interface MarketArea {
  /** Census identifier: DAUID in Canada, block group GEOID in the US. */
  id: string;
  /** Residents at the census vintage named in the market's sources. */
  pop: number;
  /** Private dwellings. */
  dwellings: number;
  /** Land area in km². */
  km2: number;
  /** Interior representative point, [lng, lat]. */
  c: [number, number];
  /** Municipality the area belongs to (census subdivision / place). */
  csd: string;
}

export interface MarketAreaFeature {
  type: 'Feature';
  properties: MarketArea;
  geometry:
    | { type: 'Polygon'; coordinates: number[][][] }
    | { type: 'MultiPolygon'; coordinates: number[][][][] };
}

/** The contents of a market's areas.geojson. */
export interface MarketAreaCollection {
  type: 'FeatureCollection';
  features: MarketAreaFeature[];
}

/** A dental clinic location from the market-wide clinic universe. */
export interface MarketClinic {
  /** Source-qualified id, e.g. "overture/<id>". */
  id: string;
  name: string | null;
  lat: number;
  lng: number;
  website: string | null;
  addr: string | null;
}

export interface MarketSource {
  name: string;
  url: string;
  licence: string;
  /** ISO date the data was pulled. */
  retrieved: string;
  /** What the data describes, e.g. "2021 Census". */
  vintage: string;
}

/** Registry entry for a market (markets.json). */
export interface MarketMeta {
  slug: string;
  name: string;
  /** [minLng, minLat, maxLng, maxLat] */
  bbox: [number, number, number, number];
  population: number;
  areas: number;
  clinics: number;
  sources: MarketSource[];
}

/** A practice from our own database that falls inside the market. */
export interface TrackedPractice {
  id: string;
  slug: string | null;
  name: string;
  city: string | null;
  latitude: number;
  longitude: number;
}
