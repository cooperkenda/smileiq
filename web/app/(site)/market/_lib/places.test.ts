import { describe, expect, it } from 'vitest';

import { largestPlaces } from './places';
import type { MarketArea } from './types';

function area(csd: string, pop: number, lng: number, lat: number): MarketArea {
  return { id: `${csd}-${lng}`, pop, dwellings: 0, km2: 1, c: [lng, lat], csd };
}

describe('largestPlaces', () => {
  const areas = [
    area('Town', 800, -113.6, 53.8),
    area('City', 5000, -113.5, 53.5),
    area('City', 4000, -113.4, 53.6),
    area('City', 0, -113.0, 53.0),
    area('Village', 300, -112.0, 52.0),
  ];

  it('ranks municipalities by residents, biggest first', () => {
    expect(largestPlaces(areas, 5).map((place) => place.name)).toEqual([
      'City',
      'Town',
      'Village',
    ]);
  });

  it('boxes only the areas where people live', () => {
    const [city] = largestPlaces(areas, 1);

    expect(city?.pop).toBe(9000);
    expect(city?.bounds).toEqual([
      [53.5, -113.5],
      [53.6, -113.4],
    ]);
  });

  it('keeps the limit', () => {
    expect(largestPlaces(areas, 2)).toHaveLength(2);
  });
});
