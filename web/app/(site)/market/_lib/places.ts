import type { MarketArea } from './types';

/** A municipality the map can zoom to. */
export interface MarketPlace {
  name: string;
  pop: number;
  /** [[south, west], [north, east]] around its populated areas. */
  bounds: [[number, number], [number, number]];
}

/**
 * The market's largest municipalities, biggest first, with the box around
 * the areas where their residents live. Areas are grouped by municipality
 * name, so two municipalities that share a name are drawn as one.
 */
export function largestPlaces(
  areas: MarketArea[],
  limit: number,
): MarketPlace[] {
  const byName = new Map<
    string,
    { pop: number; south: number; west: number; north: number; east: number }
  >();

  for (const area of areas) {
    if (area.pop === 0 || !area.csd) continue;

    const [lng, lat] = area.c;
    const place = byName.get(area.csd);

    if (place) {
      place.pop += area.pop;
      place.south = Math.min(place.south, lat);
      place.north = Math.max(place.north, lat);
      place.west = Math.min(place.west, lng);
      place.east = Math.max(place.east, lng);
    } else {
      byName.set(area.csd, {
        pop: area.pop,
        south: lat,
        north: lat,
        west: lng,
        east: lng,
      });
    }
  }

  return [...byName.entries()]
    .sort((a, b) => b[1].pop - a[1].pop)
    .slice(0, limit)
    .map(([name, place]) => ({
      name,
      pop: place.pop,
      bounds: [
        [place.south, place.west],
        [place.north, place.east],
      ],
    }));
}
