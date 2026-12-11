import { describe, expect, it } from 'vitest';

import {
  DEFAULT_EXPLORER_VIEW_STATE,
  EMPTY_PRACTICE_FILTERS,
  buildExplorerParams,
  buildPracticeFilterParams,
  countActiveFilters,
  parseExplorerViewState,
  parsePracticeFilters,
  toggleFilterValue,
} from './practice-filters';
import type { ExplorerViewState, PracticeFilters } from './practice-point';

const DSO_A = '0a000000-0000-4000-8000-000000000001';
const DSO_B = 'f4ffec15-a7b7-4449-9ccd-13d9bebcac3f';
const PRACTICE_ID = '61eeec8b-f115-46a1-a5ec-65db0f48a7d7';

const ALL_SET: PracticeFilters = {
  q: 'smile',
  states: ['AB', 'ON'],
  ownership: ['dso', 'group'],
  dsos: [DSO_A, DSO_B],
  specialties: ['Endodontics', 'Orthodontics'],
};

function filters(overrides: Partial<PracticeFilters> = {}): PracticeFilters {
  return { ...EMPTY_PRACTICE_FILTERS, ...overrides };
}

function viewState(
  overrides: Partial<ExplorerViewState> = {},
): ExplorerViewState {
  return { ...DEFAULT_EXPLORER_VIEW_STATE, ...overrides };
}

/** Search params as Next hands them to a page: repeats become an array. */
function toRaw(params: URLSearchParams): Record<string, string | string[]> {
  const raw: Record<string, string | string[]> = {};

  for (const key of new Set(params.keys())) {
    const values = params.getAll(key);

    raw[key] = values.length === 1 ? values[0]! : values;
  }

  return raw;
}

describe('parsePracticeFilters', () => {
  it('gives the empty filters for no params', () => {
    expect(parsePracticeFilters({})).toEqual(EMPTY_PRACTICE_FILTERS);
  });

  it('reads a param given once as a list of one', () => {
    expect(
      parsePracticeFilters({
        q: 'smile',
        state: 'AB',
        ownership: 'dso',
        dso: DSO_B,
        specialty: 'Orthodontics',
      }),
    ).toEqual({
      q: 'smile',
      states: ['AB'],
      ownership: ['dso'],
      dsos: [DSO_B],
      specialties: ['Orthodontics'],
    });
  });

  it('reads repeated params', () => {
    expect(
      parsePracticeFilters({
        q: 'smile',
        state: ['AB', 'ON'],
        ownership: ['dso', 'group'],
        dso: [DSO_A, DSO_B],
        specialty: ['Endodontics', 'Orthodontics'],
      }),
    ).toEqual(ALL_SET);
  });

  it('sorts each facet, so the order ticked does not matter', () => {
    const one = parsePracticeFilters({
      state: ['ON', 'AB', 'BC'],
      ownership: ['unknown', 'dso', 'independent'],
      dso: [DSO_B, DSO_A],
      specialty: ['Orthodontics', 'Endodontics'],
    });
    const other = parsePracticeFilters({
      state: ['BC', 'ON', 'AB'],
      ownership: ['independent', 'unknown', 'dso'],
      dso: [DSO_A, DSO_B],
      specialty: ['Endodontics', 'Orthodontics'],
    });

    expect(one).toEqual(other);
    expect(one.states).toEqual(['AB', 'BC', 'ON']);
    expect(one.ownership).toEqual(['dso', 'independent', 'unknown']);
    expect(one.dsos).toEqual([DSO_A, DSO_B]);
    expect(buildPracticeFilterParams(one).toString()).toBe(
      buildPracticeFilterParams(other).toString(),
    );
  });

  it('removes duplicates, including ones that differ only by spacing', () => {
    const parsed = parsePracticeFilters({
      state: ['AB', 'AB', ' AB '],
      ownership: ['dso', 'dso'],
      dso: [DSO_B, DSO_B.toUpperCase()],
      specialty: ['Orthodontics', 'Orthodontics '],
    });

    expect(parsed.states).toEqual(['AB']);
    expect(parsed.ownership).toEqual(['dso']);
    expect(parsed.dsos).toEqual([DSO_B]);
    expect(parsed.specialties).toEqual(['Orthodontics']);
  });

  it('trims values and drops empty ones', () => {
    const parsed = parsePracticeFilters({
      state: ['', '  ', ' ON '],
      ownership: ['', ' group '],
      dso: ['', ` ${DSO_B} `],
      specialty: ['   ', ' Oral Surgery '],
    });

    expect(parsed.states).toEqual(['ON']);
    expect(parsed.ownership).toEqual(['group']);
    expect(parsed.dsos).toEqual([DSO_B]);
    expect(parsed.specialties).toEqual(['Oral Surgery']);
  });

  it('treats a blank single value as not filtered', () => {
    expect(
      parsePracticeFilters({
        state: '',
        ownership: '',
        dso: '',
        specialty: ' ',
      }),
    ).toEqual(EMPTY_PRACTICE_FILTERS);
  });

  it('accepts each ownership type', () => {
    expect(
      parsePracticeFilters({
        ownership: ['independent', 'group', 'dso', 'unknown'],
      }).ownership,
    ).toEqual(['dso', 'group', 'independent', 'unknown']);
  });

  it('drops an ownership that is not a known type and keeps the rest', () => {
    expect(
      parsePracticeFilters({ ownership: ['corporate', 'dso', 'DSO', 'x,y'] })
        .ownership,
    ).toEqual(['dso']);
    expect(parsePracticeFilters({ ownership: 'corporate' }).ownership).toEqual(
      [],
    );
  });

  it('drops a dso that is not a uuid and keeps the rest', () => {
    expect(
      parsePracticeFilters({
        dso: ['passion-dental-group', DSO_B, `${DSO_B}0`, '),id.not.is.null,('],
      }).dsos,
    ).toEqual([DSO_B]);
  });

  it('takes any uuid-shaped dso and lower-cases it', () => {
    // Not a valid RFC version or variant, but Postgres accepts it.
    const loose = '00000000-0000-0000-0000-000000000001';

    expect(
      parsePracticeFilters({ dso: [loose, DSO_B.toUpperCase()] }).dsos,
    ).toEqual([loose, DSO_B]);
  });

  it('drops an absurdly long state or specialty', () => {
    const parsed = parsePracticeFilters({
      state: ['x'.repeat(101), 'AB'],
      specialty: 'y'.repeat(101),
    });

    expect(parsed.states).toEqual(['AB']);
    expect(parsed.specialties).toEqual([]);
  });

  it('keeps awkward characters in a value for the loader to quote', () => {
    const awkward = ['a, b', 'a"b', 'a\\b', 'c}d{', "o'x", '(x)'];

    expect(parsePracticeFilters({ specialty: awkward }).specialties).toEqual(
      [...awkward].sort(),
    );
  });

  it('caps each facet at 50 values', () => {
    const many = Array.from(
      { length: 80 },
      (_, index) => `S${String(index).padStart(2, '0')}`,
    );
    const parsed = parsePracticeFilters({
      state: [...many].reverse(),
      specialty: many,
    });

    // The first 50 in sorted order, whatever order they arrived in.
    expect(parsed.states).toEqual(many.slice(0, 50));
    expect(parsed.specialties).toEqual(many.slice(0, 50));
  });

  it('keeps the valid facets when another is invalid', () => {
    expect(
      parsePracticeFilters({ state: 'AB', ownership: 'nope', dso: 'nope' }),
    ).toEqual(filters({ states: ['AB'] }));
  });

  it('does not read the plural names, only the URL params', () => {
    expect(
      parsePracticeFilters({ states: 'AB', dsos: DSO_B, specialties: 'x' }),
    ).toEqual(EMPTY_PRACTICE_FILTERS);
  });

  it('ignores view-state and unknown params', () => {
    expect(
      parsePracticeFilters({ sort: 'city', dir: 'desc', page: '3', utm: 'x' }),
    ).toEqual(EMPTY_PRACTICE_FILTERS);
  });

  it('returns fresh arrays, not the shared constant', () => {
    const parsed = parsePracticeFilters({});

    expect(parsed).not.toBe(EMPTY_PRACTICE_FILTERS);
    expect(parsed.states).not.toBe(EMPTY_PRACTICE_FILTERS.states);
    expect(() => parsed.states.push('AB')).not.toThrow();
  });

  describe('search text', () => {
    it('is trimmed', () => {
      expect(parsePracticeFilters({ q: '  calgary  ' }).q).toBe('calgary');
      expect(parsePracticeFilters({ q: '   ' }).q).toBe('');
    });

    it('is capped at 100 characters', () => {
      expect(parsePracticeFilters({ q: 'a'.repeat(250) }).q).toBe(
        'a'.repeat(100),
      );
    });

    it('has no trailing space when the cap lands after one', () => {
      expect(parsePracticeFilters({ q: `${'a'.repeat(99)} bbb` }).q).toBe(
        'a'.repeat(99),
      );
    });

    it('takes the first value when repeated', () => {
      expect(parsePracticeFilters({ q: ['first', 'second'] }).q).toBe('first');
      expect(parsePracticeFilters({ q: [] }).q).toBe('');
    });

    it('keeps commas and parentheses for the loader to strip', () => {
      expect(parsePracticeFilters({ q: 'a,b(c)' }).q).toBe('a,b(c)');
    });
  });
});

describe('EMPTY_PRACTICE_FILTERS', () => {
  it('cannot be changed by accident', () => {
    expect(Object.isFrozen(EMPTY_PRACTICE_FILTERS)).toBe(true);
    expect(() => EMPTY_PRACTICE_FILTERS.states.push('AB')).toThrow();
    expect(EMPTY_PRACTICE_FILTERS.states).toEqual([]);
  });
});

describe('buildPracticeFilterParams', () => {
  it('gives an empty query string for the default state', () => {
    expect(buildPracticeFilterParams(EMPTY_PRACTICE_FILTERS).toString()).toBe(
      '',
    );
  });

  it('writes one repeated param per selected value', () => {
    expect(
      buildPracticeFilterParams(
        filters({ states: ['AB', 'ON'], ownership: ['independent'] }),
      ).toString(),
    ).toBe('state=AB&state=ON&ownership=independent');
  });

  it('writes every facet under its singular param name', () => {
    const params = buildPracticeFilterParams(ALL_SET);

    expect([...new Set(params.keys())]).toEqual([
      'q',
      'state',
      'ownership',
      'dso',
      'specialty',
    ]);
    expect(params.getAll('dso')).toEqual([DSO_A, DSO_B]);
    expect(params.getAll('specialty')).toEqual(['Endodontics', 'Orthodontics']);
  });

  it('round trips through parse', () => {
    const cases: PracticeFilters[] = [
      filters(),
      ALL_SET,
      filters({ q: 'st. albert & co, (north)' }),
      filters({ specialties: ['Oral & Maxillofacial Surgery', 'a=b&c, "d"'] }),
      filters({ ownership: ['unknown'], states: ['QC'] }),
      filters({ states: ['AB', 'BC', 'ON', 'SK'] }),
    ];

    for (const value of cases) {
      const query = buildPracticeFilterParams(value).toString();

      expect(parsePracticeFilters(toRaw(new URLSearchParams(query)))).toEqual(
        value,
      );
    }
  });
});

describe('countActiveFilters', () => {
  it('is zero for the default state', () => {
    expect(countActiveFilters(EMPTY_PRACTICE_FILTERS)).toBe(0);
  });

  it('does not count the search text', () => {
    expect(countActiveFilters(filters({ q: 'smile' }))).toBe(0);
  });

  it('counts every selected value across the four facets', () => {
    expect(countActiveFilters(filters({ states: ['AB'] }))).toBe(1);
    expect(countActiveFilters(filters({ states: ['AB', 'ON', 'BC'] }))).toBe(3);
    expect(countActiveFilters(ALL_SET)).toBe(8);
  });
});

describe('toggleFilterValue', () => {
  it('adds a value that is not selected', () => {
    expect(toggleFilterValue(filters(), 'states', 'AB')).toEqual(
      filters({ states: ['AB'] }),
    );
  });

  it('removes a value that is selected', () => {
    expect(
      toggleFilterValue(filters({ states: ['AB', 'ON'] }), 'states', 'AB'),
    ).toEqual(filters({ states: ['ON'] }));
  });

  it('works on every facet', () => {
    let value = filters();

    value = toggleFilterValue(value, 'states', 'ON');
    value = toggleFilterValue(value, 'ownership', 'group');
    value = toggleFilterValue(value, 'dsos', DSO_B);
    value = toggleFilterValue(value, 'specialties', 'Orthodontics');

    expect(value).toEqual({
      q: '',
      states: ['ON'],
      ownership: ['group'],
      dsos: [DSO_B],
      specialties: ['Orthodontics'],
    });

    value = toggleFilterValue(value, 'states', 'ON');
    value = toggleFilterValue(value, 'ownership', 'group');
    value = toggleFilterValue(value, 'dsos', DSO_B);
    value = toggleFilterValue(value, 'specialties', 'Orthodontics');

    expect(value).toEqual(EMPTY_PRACTICE_FILTERS);
  });

  it('keeps the facet in the order the parser gives', () => {
    let value = filters();

    for (const state of ['ON', 'AB', 'SK', 'BC']) {
      value = toggleFilterValue(value, 'states', state);
    }

    expect(value.states).toEqual(['AB', 'BC', 'ON', 'SK']);
    expect(
      parsePracticeFilters(toRaw(buildPracticeFilterParams(value))),
    ).toEqual(value);
  });

  it('leaves the search text and the other facets alone', () => {
    expect(toggleFilterValue(ALL_SET, 'states', 'BC')).toEqual({
      ...ALL_SET,
      states: ['AB', 'BC', 'ON'],
    });
  });

  it('returns a new object and does not change its input', () => {
    const before = filters({ states: ['AB'] });
    const after = toggleFilterValue(before, 'states', 'ON');

    expect(after).not.toBe(before);
    expect(after.states).not.toBe(before.states);
    expect(before).toEqual(filters({ states: ['AB'] }));
  });

  it('can start from the frozen empty filters', () => {
    expect(
      toggleFilterValue(EMPTY_PRACTICE_FILTERS, 'ownership', 'dso').ownership,
    ).toEqual(['dso']);
  });

  it('ignores an ownership that is not a known type', () => {
    const before = filters({ ownership: ['dso'] });
    const after = toggleFilterValue(before, 'ownership', 'corporate');

    expect(after).toEqual(before);
    expect(after).not.toBe(before);
  });

  it('does not add past the cap the parser enforces', () => {
    const full = Array.from(
      { length: 50 },
      (_, index) => `S${String(index).padStart(2, '0')}`,
    );
    const before = filters({ states: full });

    expect(toggleFilterValue(before, 'states', 'ZZ').states).toEqual(full);
    expect(toggleFilterValue(before, 'states', 'S00').states).toHaveLength(49);
  });
});

describe('parseExplorerViewState', () => {
  it('gives the defaults for no params', () => {
    expect(parseExplorerViewState({})).toEqual({
      view: null,
      sort: 'name',
      dir: 'asc',
      page: 1,
      selected: null,
      area: false,
    });
    expect(parseExplorerViewState({})).toEqual(DEFAULT_EXPLORER_VIEW_STATE);
  });

  it('reads every param', () => {
    expect(
      parseExplorerViewState({
        view: 'map',
        sort: 'verified',
        dir: 'desc',
        page: '3',
        selected: PRACTICE_ID,
        area: '1',
      }),
    ).toEqual({
      view: 'map',
      sort: 'verified',
      dir: 'desc',
      page: 3,
      selected: PRACTICE_ID,
      area: true,
    });
  });

  it('accepts each view and each sort column', () => {
    for (const view of ['split', 'table', 'map']) {
      expect(parseExplorerViewState({ view }).view).toBe(view);
    }

    for (const sort of [
      'name',
      'city',
      'state',
      'ownership',
      'dso',
      'dentists',
      'verified',
    ]) {
      expect(parseExplorerViewState({ sort }).sort).toBe(sort);
    }
  });

  it('falls back on an unknown view, sort or direction', () => {
    expect(
      parseExplorerViewState({ view: 'grid', sort: 'rating', dir: 'up' }),
    ).toEqual(DEFAULT_EXPLORER_VIEW_STATE);
    expect(parseExplorerViewState({ view: 'MAP' }).view).toBeNull();
    expect(parseExplorerViewState({ sort: 'last_verified_at' }).sort).toBe(
      'name',
    );
  });

  it('only takes a whole page number of at least 1', () => {
    expect(parseExplorerViewState({ page: '1' }).page).toBe(1);
    expect(parseExplorerViewState({ page: '12' }).page).toBe(12);
    expect(parseExplorerViewState({ page: '007' }).page).toBe(7);

    for (const page of [
      '0',
      '-1',
      '2.5',
      '1e3',
      'abc',
      '',
      ' 2',
      '3 ',
      'NaN',
      'Infinity',
      '99999999999999999999',
    ]) {
      expect(parseExplorerViewState({ page }).page).toBe(1);
    }
  });

  it('drops a selected id that is not a uuid, and lower-cases one that is', () => {
    expect(
      parseExplorerViewState({ selected: 'academy-dental' }).selected,
    ).toBe(null);
    expect(parseExplorerViewState({ selected: '' }).selected).toBeNull();
    expect(
      parseExplorerViewState({ selected: PRACTICE_ID.toUpperCase() }).selected,
    ).toBe(PRACTICE_ID);
  });

  it('turns area on only for 1', () => {
    expect(parseExplorerViewState({ area: '1' }).area).toBe(true);

    for (const area of ['0', 'true', 'yes', '', '11']) {
      expect(parseExplorerViewState({ area }).area).toBe(false);
    }
  });

  it('takes the first value of a repeated param', () => {
    expect(
      parseExplorerViewState({
        view: ['table', 'map'],
        sort: ['city', 'state'],
        dir: ['desc', 'asc'],
        page: ['4', '9'],
        selected: [PRACTICE_ID, 'nope'],
        area: ['1', '0'],
      }),
    ).toEqual({
      view: 'table',
      sort: 'city',
      dir: 'desc',
      page: 4,
      selected: PRACTICE_ID,
      area: true,
    });
    expect(parseExplorerViewState({ view: [], page: [], area: [] })).toEqual(
      DEFAULT_EXPLORER_VIEW_STATE,
    );
  });

  it('keeps the valid values when another is invalid', () => {
    expect(
      parseExplorerViewState({
        view: 'nope',
        sort: 'dso',
        page: 'x',
        area: '1',
      }),
    ).toEqual(viewState({ sort: 'dso', area: true }));
  });

  it('ignores the filter params', () => {
    expect(parseExplorerViewState({ q: 'x', state: ['AB', 'ON'] })).toEqual(
      DEFAULT_EXPLORER_VIEW_STATE,
    );
  });
});

describe('buildExplorerParams', () => {
  it('gives an empty query string for the default state', () => {
    expect(
      buildExplorerParams(
        EMPTY_PRACTICE_FILTERS,
        DEFAULT_EXPLORER_VIEW_STATE,
      ).toString(),
    ).toBe('');
  });

  it('is only the filters when the view state is default', () => {
    expect(
      buildExplorerParams(ALL_SET, DEFAULT_EXPLORER_VIEW_STATE).toString(),
    ).toBe(buildPracticeFilterParams(ALL_SET).toString());
  });

  it('writes each view-state value that is not its default', () => {
    const cases: [Partial<ExplorerViewState>, string][] = [
      [{ view: 'map' }, 'view=map'],
      [{ view: 'split' }, 'view=split'],
      [{ sort: 'city' }, 'sort=city'],
      [{ dir: 'desc' }, 'dir=desc'],
      [{ page: 2 }, 'page=2'],
      [{ selected: PRACTICE_ID }, `selected=${PRACTICE_ID}`],
      [{ area: true }, 'area=1'],
    ];

    for (const [overrides, expected] of cases) {
      expect(
        buildExplorerParams(
          EMPTY_PRACTICE_FILTERS,
          viewState(overrides),
        ).toString(),
      ).toBe(expected);
    }
  });

  it('puts the filters first, then the view state, in a fixed order', () => {
    const params = buildExplorerParams(ALL_SET, {
      view: 'table',
      sort: 'dentists',
      dir: 'desc',
      page: 5,
      selected: PRACTICE_ID,
      area: true,
    });

    expect([...new Set(params.keys())]).toEqual([
      'q',
      'state',
      'ownership',
      'dso',
      'specialty',
      'view',
      'sort',
      'dir',
      'page',
      'selected',
      'area',
    ]);
  });

  it('leaves out a page below 1', () => {
    expect(
      buildExplorerParams(
        EMPTY_PRACTICE_FILTERS,
        viewState({ page: 0 }),
      ).toString(),
    ).toBe('');
  });

  it('round trips through both parsers', () => {
    const views: ExplorerViewState[] = [
      viewState(),
      viewState({ view: 'map', area: true }),
      viewState({ sort: 'verified', dir: 'desc', page: 7 }),
      {
        view: 'split',
        sort: 'ownership',
        dir: 'desc',
        page: 2,
        selected: PRACTICE_ID,
        area: true,
      },
    ];

    for (const view of views) {
      for (const value of [filters(), ALL_SET]) {
        const raw = toRaw(buildExplorerParams(value, view));

        expect(parsePracticeFilters(raw)).toEqual(value);
        expect(parseExplorerViewState(raw)).toEqual(view);
      }
    }
  });
});
