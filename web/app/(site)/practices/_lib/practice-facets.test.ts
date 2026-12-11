import { describe, expect, it } from 'vitest';

import { type PracticeFacetRow, countPracticeFacets } from './practice-facets';
import type { PracticeFilters } from './practice-point';

const PASSION = 'f4ffec15-a7b7-4449-9ccd-13d9bebcac3f';
const DENTALCORP = '0a000000-0000-4000-8000-000000000001';
const GONE = '00000000-0000-0000-0000-00000000dead';

const DSO_NAMES = new Map([
  [PASSION, 'Passion Dental Group'],
  [DENTALCORP, 'dentalcorp'],
]);

type Selections = Pick<
  PracticeFilters,
  'states' | 'ownership' | 'dsos' | 'specialties'
>;

function selections(overrides: Partial<Selections> = {}): Selections {
  return { states: [], ownership: [], dsos: [], specialties: [], ...overrides };
}

function row(overrides: Partial<PracticeFacetRow> = {}): PracticeFacetRow {
  return {
    ownershipType: 'unknown',
    state: null,
    dsoId: null,
    specialties: [],
    ...overrides,
  };
}

function repeat(count: number, value: PracticeFacetRow): PracticeFacetRow[] {
  return Array.from({ length: count }, () => value);
}

/**
 * 10 practices:
 * - AB: 3 Passion (dso), 2 unknown
 * - ON: 1 Passion (dso), 1 dentalcorp (dso), 2 independent
 * - no state: 1 group
 */
const ROWS: PracticeFacetRow[] = [
  ...repeat(3, row({ state: 'AB', ownershipType: 'dso', dsoId: PASSION })),
  ...repeat(2, row({ state: 'AB', ownershipType: 'unknown' })),
  row({ state: 'ON', ownershipType: 'dso', dsoId: PASSION }),
  row({ state: 'ON', ownershipType: 'dso', dsoId: DENTALCORP }),
  ...repeat(2, row({ state: 'ON', ownershipType: 'independent' })),
  row({ state: null, ownershipType: 'group' }),
];

describe('countPracticeFacets', () => {
  it('gives no options at all for no rows and nothing selected', () => {
    expect(countPracticeFacets([], selections(), DSO_NAMES)).toEqual({
      ownership: [],
      states: [],
      dsos: [],
      specialties: [],
    });
  });

  it('counts every option when nothing is selected', () => {
    expect(countPracticeFacets(ROWS, selections(), DSO_NAMES)).toEqual({
      ownership: [
        { value: 'independent', count: 2 },
        { value: 'group', count: 1 },
        { value: 'dso', count: 5 },
        { value: 'unknown', count: 2 },
      ],
      states: [
        { value: 'AB', count: 5 },
        { value: 'ON', count: 4 },
      ],
      dsos: [
        { value: PASSION, label: 'Passion Dental Group', count: 4 },
        { value: DENTALCORP, label: 'dentalcorp', count: 1 },
      ],
      specialties: [],
    });
  });

  it("does not apply a facet's own selection to its own counts", () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ ownership: ['dso'] }),
      DSO_NAMES,
    );

    // Ticking "unknown" as well would add its 2: the other options stay.
    expect(facets.ownership).toEqual([
      { value: 'independent', count: 2 },
      { value: 'group', count: 1 },
      { value: 'dso', count: 5 },
      { value: 'unknown', count: 2 },
    ]);
  });

  it("applies a facet's selection to every other facet", () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ ownership: ['dso'] }),
      DSO_NAMES,
    );

    expect(facets.states).toEqual([
      { value: 'AB', count: 3 },
      { value: 'ON', count: 2 },
    ]);
    expect(facets.dsos).toEqual([
      { value: PASSION, label: 'Passion Dental Group', count: 4 },
      { value: DENTALCORP, label: 'dentalcorp', count: 1 },
    ]);
  });

  it('counts ownership under a state filter', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['AB'] }),
      DSO_NAMES,
    );

    // Independent and group have no AB practice, so they drop out.
    expect(facets.ownership).toEqual([
      { value: 'dso', count: 3 },
      { value: 'unknown', count: 2 },
    ]);
    expect(facets.states).toEqual([
      { value: 'AB', count: 5 },
      { value: 'ON', count: 4 },
    ]);
    expect(facets.dsos).toEqual([
      { value: PASSION, label: 'Passion Dental Group', count: 3 },
    ]);
  });

  it('ORs the values inside one facet', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['AB', 'ON'] }),
      DSO_NAMES,
    );

    // 9 of the 10 rows have a selected state; the group practice has none.
    expect(facets.ownership).toEqual([
      { value: 'independent', count: 2 },
      { value: 'dso', count: 5 },
      { value: 'unknown', count: 2 },
    ]);
  });

  it('ANDs across facets', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['ON'], ownership: ['dso'] }),
      DSO_NAMES,
    );

    expect(facets.dsos).toEqual([
      { value: DENTALCORP, label: 'dentalcorp', count: 1 },
      { value: PASSION, label: 'Passion Dental Group', count: 1 },
    ]);
    // Ownership sees only the state filter; states only the ownership one.
    expect(facets.ownership).toEqual([
      { value: 'independent', count: 2 },
      { value: 'dso', count: 2 },
    ]);
    expect(facets.states).toEqual([
      { value: 'AB', count: 3 },
      { value: 'ON', count: 2 },
    ]);
  });

  it('keeps a selected option that the other filters have emptied, at zero', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['AB'], ownership: ['independent'] }),
      DSO_NAMES,
    );

    expect(facets.ownership).toEqual([
      { value: 'independent', count: 0 },
      { value: 'dso', count: 3 },
      { value: 'unknown', count: 2 },
    ]);
  });

  it('keeps a selected value nobody has, in every facet', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['ZZ'], dsos: [GONE], specialties: ['Nope'] }),
      DSO_NAMES,
    );

    // Each facet is counted under the other two selections, which match
    // nothing, so only the ticked values remain.
    expect(facets.states).toEqual([{ value: 'ZZ', count: 0 }]);
    expect(facets.dsos).toEqual([{ value: GONE, count: 0 }]);
    expect(facets.specialties).toEqual([{ value: 'Nope', count: 0 }]);
    expect(facets.ownership).toEqual([]);
  });

  it('gives a selected value its real count, not zero, when it has one', () => {
    const facets = countPracticeFacets(
      ROWS,
      selections({ states: ['ON'] }),
      DSO_NAMES,
    );

    expect(facets.states).toEqual([
      { value: 'AB', count: 5 },
      { value: 'ON', count: 4 },
    ]);
  });

  it('leaves out the label of a DSO it has no name for', () => {
    const rows = [row({ dsoId: GONE }), row({ dsoId: PASSION })];
    const facets = countPracticeFacets(rows, selections(), DSO_NAMES);

    expect(facets.dsos).toEqual([
      { value: GONE, count: 1 },
      { value: PASSION, label: 'Passion Dental Group', count: 1 },
    ]);
    expect(facets.dsos[0]).not.toHaveProperty('label');
  });

  it('does not offer "no state" or "no DSO" as options', () => {
    const facets = countPracticeFacets(
      [row(), row({ state: '', dsoId: '' })],
      selections(),
      DSO_NAMES,
    );

    expect(facets.states).toEqual([]);
    expect(facets.dsos).toEqual([]);
    expect(facets.ownership).toEqual([{ value: 'unknown', count: 2 }]);
  });

  describe('ordering', () => {
    it('lists ownership in the fixed product order, not by count', () => {
      const rows = [
        ...repeat(5, row({ ownershipType: 'unknown' })),
        ...repeat(3, row({ ownershipType: 'dso' })),
        row({ ownershipType: 'group' }),
        ...repeat(2, row({ ownershipType: 'independent' })),
      ];

      expect(
        countPracticeFacets(rows, selections(), DSO_NAMES).ownership.map(
          (option) => option.value,
        ),
      ).toEqual(['independent', 'group', 'dso', 'unknown']);
    });

    it('lists states by value, including a selected one at zero', () => {
      const rows = [
        ...repeat(1, row({ state: 'SK' })),
        ...repeat(9, row({ state: 'ON' })),
        ...repeat(4, row({ state: 'AB' })),
      ];

      expect(
        countPracticeFacets(rows, selections({ states: ['BC'] }), DSO_NAMES)
          .states,
      ).toEqual([
        { value: 'AB', count: 4 },
        { value: 'BC', count: 0 },
        { value: 'ON', count: 9 },
        { value: 'SK', count: 1 },
      ]);
    });

    it('lists DSOs by count, then by name ignoring case', () => {
      const zeta = '00000000-0000-0000-0000-00000000000a';
      const alpha = '00000000-0000-0000-0000-00000000000f';
      const names = new Map([
        ...DSO_NAMES,
        [zeta, 'Zeta Dental'],
        [alpha, 'alpha dental'],
      ]);
      const rows = [
        ...repeat(2, row({ dsoId: zeta })),
        ...repeat(2, row({ dsoId: alpha })),
        ...repeat(2, row({ dsoId: PASSION })),
        ...repeat(7, row({ dsoId: DENTALCORP })),
      ];

      expect(
        countPracticeFacets(rows, selections(), names).dsos.map(
          (option) => option.label,
        ),
      ).toEqual([
        'dentalcorp',
        'alpha dental',
        'Passion Dental Group',
        'Zeta Dental',
      ]);
    });

    it('lists specialties by count, then by name', () => {
      const rows = [
        row({ specialties: ['Orthodontics', 'Endodontics'] }),
        row({ specialties: ['Orthodontics', 'Periodontics'] }),
        row({ specialties: ['Orthodontics'] }),
      ];

      expect(
        countPracticeFacets(rows, selections(), DSO_NAMES).specialties,
      ).toEqual([
        { value: 'Orthodontics', count: 3 },
        { value: 'Endodontics', count: 1 },
        { value: 'Periodontics', count: 1 },
      ]);
    });
  });

  describe('specialties', () => {
    const rows = [
      row({ state: 'AB', specialties: ['Orthodontics', 'Endodontics'] }),
      row({ state: 'AB', specialties: ['Orthodontics'] }),
      row({ state: 'ON', specialties: ['Endodontics'] }),
      row({ state: 'ON', specialties: [] }),
    ];

    it('count a practice once under each of its specialties', () => {
      expect(
        countPracticeFacets(rows, selections(), DSO_NAMES).specialties,
      ).toEqual([
        { value: 'Endodontics', count: 2 },
        { value: 'Orthodontics', count: 2 },
      ]);
    });

    it('count a specialty listed twice on one practice once', () => {
      const facets = countPracticeFacets(
        [row({ specialties: ['Orthodontics', 'Orthodontics', ''] })],
        selections(),
        DSO_NAMES,
      );

      expect(facets.specialties).toEqual([{ value: 'Orthodontics', count: 1 }]);
    });

    it('filter the other facets by any selected specialty', () => {
      const facets = countPracticeFacets(
        rows,
        selections({ specialties: ['Orthodontics'] }),
        DSO_NAMES,
      );

      expect(facets.states).toEqual([{ value: 'AB', count: 2 }]);
      // Its own selection is not applied to itself.
      expect(facets.specialties).toEqual([
        { value: 'Endodontics', count: 2 },
        { value: 'Orthodontics', count: 2 },
      ]);
    });

    it('are narrowed by the other facets', () => {
      const facets = countPracticeFacets(
        rows,
        selections({ states: ['ON'] }),
        DSO_NAMES,
      );

      expect(facets.specialties).toEqual([{ value: 'Endodontics', count: 1 }]);
    });
  });

  it('does not change its inputs', () => {
    const chosen = selections({ states: ['ON', 'AB'] });
    const rows = [row({ state: 'AB', specialties: ['b', 'a'] })];

    countPracticeFacets(rows, chosen, DSO_NAMES);

    expect(chosen.states).toEqual(['ON', 'AB']);
    expect(rows[0]!.specialties).toEqual(['b', 'a']);
  });
});
