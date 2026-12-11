import { describe, expect, it } from 'vitest';

import type { PracticePoint } from './practice-point';
import { paginate, sortPracticePoints } from './practice-table';

function point(
  id: string,
  overrides: Partial<PracticePoint> = {},
): PracticePoint {
  return {
    id,
    slug: id,
    name: id,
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

function dso(name: string): PracticePoint['dso'] {
  return { id: `dso-${name}`, name, slug: null };
}

function ids(points: PracticePoint[]): string[] {
  return points.map((p) => p.id);
}

describe('sortPracticePoints', () => {
  it('returns an empty array for no points', () => {
    expect(sortPracticePoints([], 'name', 'asc')).toEqual([]);
  });

  it('returns a new array and leaves the input as it was', () => {
    const input = [point('b'), point('a')];
    const sorted = sortPracticePoints(input, 'name', 'asc');

    expect(sorted).not.toBe(input);
    expect(ids(input)).toEqual(['b', 'a']);
    expect(ids(sorted)).toEqual(['a', 'b']);
  });

  it('sorts by name in both directions', () => {
    const points = [
      point('2', { name: 'Maple Dental' }),
      point('3', { name: 'Zen Dental' }),
      point('1', { name: 'Aspen Dental' }),
    ];

    expect(ids(sortPracticePoints(points, 'name', 'asc'))).toEqual([
      '1',
      '2',
      '3',
    ]);
    expect(ids(sortPracticePoints(points, 'name', 'desc'))).toEqual([
      '3',
      '2',
      '1',
    ]);
  });

  it('ignores case', () => {
    const points = [
      point('1', { name: 'banff dental' }),
      point('2', { name: 'Aspen Dental' }),
      point('3', { name: 'CANMORE DENTAL' }),
    ];

    expect(ids(sortPracticePoints(points, 'name', 'asc'))).toEqual([
      '2',
      '1',
      '3',
    ]);
  });

  it('compares by locale, so accented letters sit with their base letter', () => {
    const points = [
      point('1', { city: 'Zurich' }),
      point('2', { city: 'Édmonton' }),
      point('3', { city: 'Calgary' }),
    ];

    expect(ids(sortPracticePoints(points, 'city', 'asc'))).toEqual([
      '3',
      '2',
      '1',
    ]);
  });

  it('compares digits in text as numbers', () => {
    const points = [
      point('1', { name: 'Clinic 10' }),
      point('2', { name: 'Clinic 2' }),
    ];

    expect(ids(sortPracticePoints(points, 'name', 'asc'))).toEqual(['2', '1']);
  });

  it('sorts each column on its own field', () => {
    const points = [
      point('a', {
        name: 'A',
        city: 'Red Deer',
        state: 'ON',
        ownershipType: 'independent',
        dso: dso('Zeta'),
        dentistCount: 3,
        lastVerifiedAt: '2026-03-01T00:00:00+00:00',
      }),
      point('b', {
        name: 'B',
        city: 'Calgary',
        state: 'BC',
        ownershipType: 'group',
        dso: dso('Mid'),
        dentistCount: 12,
        lastVerifiedAt: '2026-01-01T00:00:00+00:00',
      }),
      point('c', {
        name: 'C',
        city: 'Edmonton',
        state: 'AB',
        ownershipType: 'dso',
        dso: dso('Alpha'),
        dentistCount: 1,
        lastVerifiedAt: '2026-02-01T00:00:00+00:00',
      }),
    ];

    expect(ids(sortPracticePoints(points, 'name', 'asc'))).toEqual([
      'a',
      'b',
      'c',
    ]);
    expect(ids(sortPracticePoints(points, 'city', 'asc'))).toEqual([
      'b',
      'c',
      'a',
    ]);
    expect(ids(sortPracticePoints(points, 'state', 'asc'))).toEqual([
      'c',
      'b',
      'a',
    ]);
    expect(ids(sortPracticePoints(points, 'ownership', 'asc'))).toEqual([
      'c',
      'b',
      'a',
    ]);
    expect(ids(sortPracticePoints(points, 'dso', 'asc'))).toEqual([
      'c',
      'b',
      'a',
    ]);
    expect(ids(sortPracticePoints(points, 'dentists', 'asc'))).toEqual([
      'c',
      'a',
      'b',
    ]);
    expect(ids(sortPracticePoints(points, 'verified', 'asc'))).toEqual([
      'b',
      'c',
      'a',
    ]);
    expect(ids(sortPracticePoints(points, 'verified', 'desc'))).toEqual([
      'a',
      'c',
      'b',
    ]);
  });

  it('sorts numbers as numbers, not as text', () => {
    const points = [
      point('1', { dentistCount: 10 }),
      point('2', { dentistCount: 9 }),
      point('3', { dentistCount: 100 }),
    ];

    expect(ids(sortPracticePoints(points, 'dentists', 'asc'))).toEqual([
      '2',
      '1',
      '3',
    ]);
    expect(ids(sortPracticePoints(points, 'dentists', 'desc'))).toEqual([
      '3',
      '1',
      '2',
    ]);
  });

  it('sorts dates by time, whatever their time zone offset', () => {
    const points = [
      // 07:00 UTC
      point('1', { lastVerifiedAt: '2026-05-01T01:00:00-06:00' }),
      // 06:30 UTC, though its text sorts after the first
      point('2', { lastVerifiedAt: '2026-05-01T06:30:00+00:00' }),
    ];

    expect(ids(sortPracticePoints(points, 'verified', 'asc'))).toEqual([
      '2',
      '1',
    ]);
  });

  describe('rows with no value', () => {
    it('come last in both directions for text', () => {
      const points = [
        point('none', { city: null }),
        point('b', { city: 'Banff' }),
        point('a', { city: 'Airdrie' }),
      ];

      expect(ids(sortPracticePoints(points, 'city', 'asc'))).toEqual([
        'a',
        'b',
        'none',
      ]);
      expect(ids(sortPracticePoints(points, 'city', 'desc'))).toEqual([
        'b',
        'a',
        'none',
      ]);
    });

    it('come last in both directions for numbers, and zero is a value', () => {
      const points = [
        point('none', { dentistCount: null }),
        point('zero', { dentistCount: 0 }),
        point('five', { dentistCount: 5 }),
      ];

      expect(ids(sortPracticePoints(points, 'dentists', 'asc'))).toEqual([
        'zero',
        'five',
        'none',
      ]);
      expect(ids(sortPracticePoints(points, 'dentists', 'desc'))).toEqual([
        'five',
        'zero',
        'none',
      ]);
    });

    it('come last in both directions for dates', () => {
      const points = [
        point('never', { lastVerifiedAt: null }),
        point('broken', { lastVerifiedAt: 'not a date' }),
        point('old', { lastVerifiedAt: '2025-01-01T00:00:00+00:00' }),
        point('new', { lastVerifiedAt: '2026-01-01T00:00:00+00:00' }),
      ];

      expect(ids(sortPracticePoints(points, 'verified', 'asc'))).toEqual([
        'old',
        'new',
        'broken',
        'never',
      ]);
      expect(ids(sortPracticePoints(points, 'verified', 'desc'))).toEqual([
        'new',
        'old',
        'broken',
        'never',
      ]);
    });

    it('treat a practice without a DSO as having no value', () => {
      const points = [
        point('solo', { dso: null }),
        point('z', { dso: dso('Zeta') }),
        point('a', { dso: dso('Alpha') }),
      ];

      expect(ids(sortPracticePoints(points, 'dso', 'asc'))).toEqual([
        'a',
        'z',
        'solo',
      ]);
      expect(ids(sortPracticePoints(points, 'dso', 'desc'))).toEqual([
        'z',
        'a',
        'solo',
      ]);
    });

    it('treat empty and blank text as no value', () => {
      const points = [
        point('empty', { city: '' }),
        point('blank', { city: '   ' }),
        point('real', { city: 'Calgary' }),
      ];

      expect(ids(sortPracticePoints(points, 'city', 'asc'))).toEqual([
        'real',
        'blank',
        'empty',
      ]);
      expect(ids(sortPracticePoints(points, 'city', 'desc'))).toEqual([
        'real',
        'blank',
        'empty',
      ]);
    });

    it('are ordered by name among themselves', () => {
      const points = [
        point('3', { name: 'Zen' }),
        point('1', { name: 'Aspen' }),
        point('2', { name: 'Maple' }),
      ];

      expect(ids(sortPracticePoints(points, 'dentists', 'asc'))).toEqual([
        '1',
        '2',
        '3',
      ]);
      expect(ids(sortPracticePoints(points, 'dentists', 'desc'))).toEqual([
        '1',
        '2',
        '3',
      ]);
    });
  });

  describe('ties', () => {
    it('are broken by name, ascending in both directions', () => {
      const points = [
        point('3', { name: 'Zen', state: 'AB' }),
        point('1', { name: 'Aspen', state: 'AB' }),
        point('4', { name: 'Birch', state: 'ON' }),
        point('2', { name: 'Maple', state: 'AB' }),
      ];

      expect(ids(sortPracticePoints(points, 'state', 'asc'))).toEqual([
        '1',
        '2',
        '3',
        '4',
      ]);
      expect(ids(sortPracticePoints(points, 'state', 'desc'))).toEqual([
        '4',
        '1',
        '2',
        '3',
      ]);
    });

    it('are broken by id when the names match too', () => {
      const points = [
        point('c', { name: 'Smile Dental' }),
        point('a', { name: 'Smile Dental' }),
        point('b', { name: 'smile dental' }),
      ];

      expect(ids(sortPracticePoints(points, 'name', 'asc'))).toEqual([
        'a',
        'b',
        'c',
      ]);
      expect(ids(sortPracticePoints(points, 'name', 'desc'))).toEqual([
        'a',
        'b',
        'c',
      ]);
      expect(ids(sortPracticePoints(points, 'city', 'asc'))).toEqual([
        'a',
        'b',
        'c',
      ]);
    });

    it('give the same order whatever order the input was in', () => {
      const points = [
        point('1', { name: 'A', state: 'AB' }),
        point('2', { name: 'A', state: 'AB' }),
        point('3', { name: 'B', state: null }),
        point('4', { name: 'B', state: null }),
        point('5', { name: 'C', state: 'ON' }),
      ];
      const expected = ids(sortPracticePoints(points, 'state', 'desc'));

      expect(
        ids(sortPracticePoints([...points].reverse(), 'state', 'desc')),
      ).toEqual(expected);
      expect(expected).toEqual(['5', '1', '2', '3', '4']);
    });
  });
});

describe('paginate', () => {
  const items = Array.from({ length: 53 }, (_, index) => index + 1);

  it('gives the first page', () => {
    expect(paginate(items, 1, 25)).toEqual({
      items: items.slice(0, 25),
      page: 1,
      pageCount: 3,
      from: 1,
      to: 25,
      total: 53,
    });
  });

  it('gives a middle page', () => {
    const result = paginate(items, 2, 25);

    expect(result.items).toEqual(items.slice(25, 50));
    expect(result).toMatchObject({ page: 2, from: 26, to: 50 });
  });

  it('gives a short last page', () => {
    expect(paginate(items, 3, 25)).toEqual({
      items: [51, 52, 53],
      page: 3,
      pageCount: 3,
      from: 51,
      to: 53,
      total: 53,
    });
  });

  it('has one page of zero items, from 0 to 0, for an empty list', () => {
    expect(paginate([], 1, 25)).toEqual({
      items: [],
      page: 1,
      pageCount: 1,
      from: 0,
      to: 0,
      total: 0,
    });
    expect(paginate([], 4, 25)).toMatchObject({ page: 1, from: 0, to: 0 });
  });

  it('clamps a page past the end to the last page', () => {
    expect(paginate(items, 9, 25)).toMatchObject({
      items: [51, 52, 53],
      page: 3,
      from: 51,
      to: 53,
    });
  });

  it('clamps a page below 1 to the first page', () => {
    expect(paginate(items, 0, 25)).toMatchObject({ page: 1, from: 1, to: 25 });
    expect(paginate(items, -3, 25)).toMatchObject({ page: 1, from: 1, to: 25 });
  });

  it('treats a page that is not a number as the first, and rounds a fraction down', () => {
    expect(paginate(items, Number.NaN, 25).page).toBe(1);
    expect(paginate(items, 2.9, 25).page).toBe(2);
  });

  it('has exactly one full page when the list fills it', () => {
    expect(paginate(items.slice(0, 25), 1, 25)).toMatchObject({
      pageCount: 1,
      from: 1,
      to: 25,
      total: 25,
    });
    expect(paginate(items.slice(0, 26), 2, 25)).toMatchObject({
      items: [26],
      pageCount: 2,
      from: 26,
      to: 26,
    });
  });

  it('never divides by a page size below 1', () => {
    expect(paginate(items, 1, 0)).toMatchObject({
      items: [1],
      pageCount: 53,
      from: 1,
      to: 1,
    });
  });

  it('does not change its input', () => {
    const input = [1, 2, 3];
    const result = paginate(input, 1, 2);

    expect(result.items).not.toBe(input);
    expect(input).toEqual([1, 2, 3]);
  });
});
