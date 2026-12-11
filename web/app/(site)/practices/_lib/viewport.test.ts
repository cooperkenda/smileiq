import { describe, expect, it } from 'vitest';

import type {
  MapBounds,
  MappedPracticePoint,
  PracticePoint,
} from './practice-point';
import { pointsInBounds, summarizeOwnership, toMappedPoints } from './viewport';

function point(overrides: Partial<PracticePoint> = {}): PracticePoint {
  return {
    id: 'p1',
    slug: 'p1',
    name: 'Practice',
    ownershipType: 'unknown',
    status: 'active',
    dso: null,
    addressLine1: null,
    city: null,
    state: null,
    postalCode: null,
    latitude: null,
    longitude: null,
    domain: null,
    website: null,
    phone: null,
    dentistCount: null,
    operatoryCount: null,
    openedYear: null,
    acceptingNewPatients: null,
    specialties: [],
    currentPms: null,
    rating: null,
    keyContact: null,
    latestSignal: null,
    lastVerifiedAt: null,
    ...overrides,
  };
}

function mapped(
  id: string,
  latitude: number,
  longitude: number,
): MappedPracticePoint {
  return { ...point({ id }), latitude, longitude };
}

function ids(points: { id: string }[]): string[] {
  return points.map((p) => p.id);
}

describe('toMappedPoints', () => {
  it('returns nothing for no points', () => {
    expect(toMappedPoints([])).toEqual([]);
  });

  it('keeps points with both coordinates', () => {
    const calgary = point({ id: 'yyc', latitude: 51.05, longitude: -114.07 });

    expect(toMappedPoints([calgary])).toEqual([calgary]);
  });

  it('drops points missing either coordinate', () => {
    const points = [
      point({ id: 'none' }),
      point({ id: 'lat-only', latitude: 51.05 }),
      point({ id: 'lng-only', longitude: -114.07 }),
      point({ id: 'both', latitude: 51.05, longitude: -114.07 }),
    ];

    expect(ids(toMappedPoints(points))).toEqual(['both']);
  });

  it('drops coordinates that are not finite', () => {
    const points = [
      point({ id: 'nan', latitude: Number.NaN, longitude: -114.07 }),
      point({
        id: 'inf',
        latitude: 51.05,
        longitude: Number.POSITIVE_INFINITY,
      }),
    ];

    expect(toMappedPoints(points)).toEqual([]);
  });

  it('keeps zero, which is a coordinate and not a missing value', () => {
    expect(
      ids(toMappedPoints([point({ id: 'zero', latitude: 0, longitude: 0 })])),
    ).toEqual(['zero']);
  });

  it('keeps the order it was given', () => {
    const points = [
      point({ id: 'b', latitude: 1, longitude: 1 }),
      point({ id: 'skip' }),
      point({ id: 'a', latitude: 2, longitude: 2 }),
    ];

    expect(ids(toMappedPoints(points))).toEqual(['b', 'a']);
  });
});

describe('pointsInBounds', () => {
  const alberta: MapBounds = { south: 49, west: -120, north: 60, east: -110 };

  const calgary = mapped('calgary', 51.05, -114.07);
  const edmonton = mapped('edmonton', 53.55, -113.49);
  const toronto = mapped('toronto', 43.65, -79.38);
  const vancouver = mapped('vancouver', 49.28, -123.12);

  it('returns nothing for no points', () => {
    expect(pointsInBounds([], alberta)).toEqual([]);
  });

  it('keeps the points inside the rectangle, in order', () => {
    expect(
      ids(pointsInBounds([toronto, edmonton, vancouver, calgary], alberta)),
    ).toEqual(['edmonton', 'calgary']);
  });

  it('includes points on the edges', () => {
    const corners = [
      mapped('sw', 49, -120),
      mapped('ne', 60, -110),
      mapped('just-north', 60.0001, -115),
      mapped('just-west', 55, -120.0001),
    ];

    expect(ids(pointsInBounds(corners, alberta))).toEqual(['sw', 'ne']);
  });

  it('checks latitude as well as longitude', () => {
    const southOfAlberta = mapped('montana', 47, -114);

    expect(pointsInBounds([southOfAlberta], alberta)).toEqual([]);
  });

  describe('across the antimeridian', () => {
    const fiji = mapped('fiji', -17.7, 178);
    const samoa = mapped('samoa', -13.8, -172);
    const sydney = mapped('sydney', -33.9, 151.2);
    const greenwich = mapped('greenwich', -10, 0);
    const all = [fiji, samoa, sydney, greenwich];

    it('handles west greater than east', () => {
      const pacific: MapBounds = {
        south: -40,
        west: 170,
        north: 0,
        east: -170,
      };

      expect(ids(pointsInBounds(all, pacific))).toEqual(['fiji', 'samoa']);
    });

    it('handles an unwrapped east past 180', () => {
      const pacific: MapBounds = { south: -40, west: 170, north: 0, east: 190 };

      expect(ids(pointsInBounds(all, pacific))).toEqual(['fiji', 'samoa']);
    });

    it('handles an unwrapped west below -180', () => {
      const pacific: MapBounds = {
        south: -40,
        west: -190,
        north: 0,
        east: -170,
      };

      expect(ids(pointsInBounds(all, pacific))).toEqual(['fiji', 'samoa']);
    });

    it('includes points on the edges and on the line itself', () => {
      const pacific: MapBounds = {
        south: -40,
        west: 170,
        north: 0,
        east: -170,
      };
      const edges = [
        mapped('west-edge', -20, 170),
        mapped('east-edge', -20, -170),
        mapped('line-east', -20, 180),
        mapped('line-west', -20, -180),
        mapped('outside', -20, 169.9),
      ];

      expect(ids(pointsInBounds(edges, pacific))).toEqual([
        'west-edge',
        'east-edge',
        'line-east',
        'line-west',
      ]);
    });

    it('still filters by latitude', () => {
      const pacific: MapBounds = {
        south: -15,
        west: 170,
        north: 0,
        east: -170,
      };

      expect(ids(pointsInBounds(all, pacific))).toEqual(['samoa']);
    });
  });

  it('matches every longitude when the view is a full turn or wider', () => {
    const points = [
      mapped('west', 10, -179),
      mapped('middle', 10, 0),
      mapped('east', 10, 179),
      mapped('too-far-north', 80, 0),
    ];
    const expected = ['west', 'middle', 'east'];

    expect(
      ids(
        pointsInBounds(points, { south: 0, west: -180, north: 50, east: 180 }),
      ),
    ).toEqual(expected);
    expect(
      ids(
        pointsInBounds(points, { south: 0, west: -400, north: 50, east: 400 }),
      ),
    ).toEqual(expected);
  });

  it('matches a view that was panned a whole turn away', () => {
    const shifted: MapBounds = { south: 49, west: 240, north: 60, east: 250 };

    expect(ids(pointsInBounds([calgary, toronto], shifted))).toEqual([
      'calgary',
    ]);
  });

  it('returns nothing for bounds that are not numbers', () => {
    const broken: MapBounds = {
      south: Number.NaN,
      west: Number.NaN,
      north: Number.NaN,
      east: Number.NaN,
    };

    expect(pointsInBounds([calgary], broken)).toEqual([]);
  });
});

describe('summarizeOwnership', () => {
  it('is all zero for no points', () => {
    expect(summarizeOwnership([])).toEqual({
      total: 0,
      counts: { independent: 0, group: 0, dso: 0, unknown: 0 },
      shares: { independent: 0, group: 0, dso: 0, unknown: 0 },
    });
  });

  it('counts each ownership type and its share of the total', () => {
    const summary = summarizeOwnership([
      { ownershipType: 'dso' },
      { ownershipType: 'dso' },
      { ownershipType: 'independent' },
      { ownershipType: 'unknown' },
    ]);

    expect(summary).toEqual({
      total: 4,
      counts: { independent: 1, group: 0, dso: 2, unknown: 1 },
      shares: { independent: 0.25, group: 0, dso: 0.5, unknown: 0.25 },
    });
  });

  it('gives a single type the whole share', () => {
    const summary = summarizeOwnership([
      { ownershipType: 'group' },
      { ownershipType: 'group' },
    ]);

    expect(summary.shares).toEqual({
      independent: 0,
      group: 1,
      dso: 0,
      unknown: 0,
    });
  });

  it('has shares that add up to one', () => {
    const summary = summarizeOwnership([
      { ownershipType: 'dso' },
      { ownershipType: 'group' },
      { ownershipType: 'independent' },
    ]);
    const sum = Object.values(summary.shares).reduce((a, b) => a + b, 0);

    expect(sum).toBeCloseTo(1);
  });

  it('accepts full practice points', () => {
    expect(
      summarizeOwnership([point({ ownershipType: 'dso' })]).counts.dso,
    ).toBe(1);
  });
});
