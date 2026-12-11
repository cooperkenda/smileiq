import { z } from 'zod';

import {
  EXPLORER_VIEWS,
  type ExplorerViewState,
  OWNERSHIP_TYPES,
  PRACTICE_SORT_COLUMNS,
  type PracticeFilters,
} from './practice-point';

/**
 * The practices explorer keeps its state in the URL: which practices match
 * (`PracticeFilters`) and how they are shown (`ExplorerViewState`). This
 * module turns the raw search params into both and back. Client-safe: the
 * server page parses with it and the controls build links with it.
 */

type RawSearchParams = Record<string, string | string[] | undefined>;

/** Longest search text kept; the rest of a pasted paragraph is dropped. */
const MAX_QUERY_LENGTH = 100;

/** A state or specialty longer than this is not a real value. */
const MAX_VALUE_LENGTH = 100;

/** Most values kept per facet, so a crafted URL cannot build a huge query. */
const MAX_FACET_VALUES = 50;

function emptyFilters(): PracticeFilters {
  return { q: '', states: [], ownership: [], dsos: [], specialties: [] };
}

// Frozen all the way down: this object is shared by every request and every
// component, so a stray `push` must fail loudly rather than leak.
function frozenFilters(): Readonly<PracticeFilters> {
  const filters = emptyFilters();

  Object.freeze(filters.states);
  Object.freeze(filters.ownership);
  Object.freeze(filters.dsos);
  Object.freeze(filters.specialties);

  return Object.freeze(filters);
}

export const EMPTY_PRACTICE_FILTERS: Readonly<PracticeFilters> =
  frozenFilters();

export const DEFAULT_EXPLORER_VIEW_STATE: Readonly<ExplorerViewState> =
  Object.freeze({
    view: null,
    sort: 'name',
    dir: 'asc',
    page: 1,
    selected: null,
    area: false,
  });

/** Next delivers a repeated param (`?view=map&view=table`) as an array. */
function firstValue(value: unknown): unknown {
  return Array.isArray(value) ? value[0] : value;
}

/** A param given once, several times or not at all, as a list. */
function allValues(value: unknown): unknown[] {
  if (value === undefined) return [];

  return Array.isArray(value) ? value : [value];
}

/**
 * De-duplicated and sorted, so the same selection always gives the same URL
 * whatever order it was ticked in. Sorted by code unit, not by locale: the
 * server and the browser must agree on the order.
 */
function normalizeValues<Value extends string>(values: Value[]): Value[] {
  return [...new Set(values)].sort();
}

/**
 * A repeated param as a clean list. Each value recovers on its own (an
 * invalid one is dropped, the rest are kept), and so does the whole facet.
 */
function facetValues<Value extends string>(value: z.ZodType<Value>) {
  return z.preprocess(
    allValues,
    z
      .array(value.nullable().catch(null))
      .transform((values) =>
        normalizeValues(values.filter((item) => item !== null)).slice(
          0,
          MAX_FACET_VALUES,
        ),
      )
      .catch([]),
  );
}

const text = z.string().trim().min(1).max(MAX_VALUE_LENGTH);

// A practice or DSO id. Both are uuid columns: any other text would make
// Postgres reject the whole query, so it is dropped here. `guid` takes any
// uuid-shaped value, as Postgres does, where `uuid` would insist on an RFC
// version.
const id = z.string().trim().toLowerCase().pipe(z.guid());

const PracticeFiltersSchema = z.object({
  q: z.preprocess(
    firstValue,
    z
      .string()
      .transform((value) => value.trim().slice(0, MAX_QUERY_LENGTH).trim())
      .catch(''),
  ),
  states: facetValues(text),
  ownership: facetValues(z.string().trim().pipe(z.enum(OWNERSHIP_TYPES))),
  dsos: facetValues(id),
  specialties: facetValues(text),
});

/**
 * Parse the data filters from the page's search params. Unknown or invalid
 * values fall back to "not filtered"; this never throws.
 */
export function parsePracticeFilters(raw: RawSearchParams): PracticeFilters {
  // The URL names each param in the singular; the filters hold lists.
  const result = PracticeFiltersSchema.safeParse({
    q: raw.q,
    states: raw.state,
    ownership: raw.ownership,
    dsos: raw.dso,
    specialties: raw.specialty,
  });

  return result.success ? result.data : emptyFilters();
}

/**
 * Serialise the filters for a link or `router.replace`, one repeated param
 * per selected value. Defaults are left out, so the default state gives an
 * empty query string.
 */
export function buildPracticeFilterParams(
  filters: PracticeFilters,
): URLSearchParams {
  const params = new URLSearchParams();

  if (filters.q) params.set('q', filters.q);

  for (const state of filters.states) params.append('state', state);
  for (const type of filters.ownership) params.append('ownership', type);
  for (const dso of filters.dsos) params.append('dso', dso);
  for (const name of filters.specialties) params.append('specialty', name);

  return params;
}

/** How many filter values are selected. The search text is not a filter. */
export function countActiveFilters(filters: PracticeFilters): number {
  return (
    filters.states.length +
    filters.ownership.length +
    filters.dsos.length +
    filters.specialties.length
  );
}

function toggled<Value extends string>(values: Value[], value: Value): Value[] {
  if (values.includes(value)) {
    return values.filter((item) => item !== value);
  }

  // The parser keeps at most this many, so one more would not survive the
  // URL: leave the selection as it is.
  if (values.length >= MAX_FACET_VALUES) return [...values];

  return normalizeValues([...values, value]);
}

/**
 * Tick or untick one value of one facet. Returns new filters, with the facet
 * in the same canonical order the parser gives.
 */
export function toggleFilterValue(
  filters: PracticeFilters,
  facet: 'states' | 'ownership' | 'dsos' | 'specialties',
  value: string,
): PracticeFilters {
  switch (facet) {
    case 'states':
      return { ...filters, states: toggled(filters.states, value) };

    case 'ownership': {
      const type = OWNERSHIP_TYPES.find((item) => item === value);

      // Not an ownership type: nothing to toggle.
      if (!type) return { ...filters };

      return { ...filters, ownership: toggled(filters.ownership, type) };
    }

    case 'dsos':
      return { ...filters, dsos: toggled(filters.dsos, value) };

    case 'specialties':
      return { ...filters, specialties: toggled(filters.specialties, value) };
  }
}

const ExplorerViewStateSchema = z.object({
  view: z.preprocess(
    firstValue,
    z.enum(EXPLORER_VIEWS).nullable().catch(DEFAULT_EXPLORER_VIEW_STATE.view),
  ),
  sort: z.preprocess(
    firstValue,
    z.enum(PRACTICE_SORT_COLUMNS).catch(DEFAULT_EXPLORER_VIEW_STATE.sort),
  ),
  dir: z.preprocess(
    firstValue,
    z.enum(['asc', 'desc']).catch(DEFAULT_EXPLORER_VIEW_STATE.dir),
  ),
  // Digits only: `2.5`, `1e3` and `-1` are not page numbers. A number too
  // large to be exact is not one either.
  page: z.preprocess(
    firstValue,
    z
      .string()
      .regex(/^\d+$/)
      .transform(Number)
      .pipe(z.number().int().min(1).max(Number.MAX_SAFE_INTEGER))
      .catch(DEFAULT_EXPLORER_VIEW_STATE.page),
  ),
  selected: z.preprocess(
    firstValue,
    id.nullable().catch(DEFAULT_EXPLORER_VIEW_STATE.selected),
  ),
  area: z
    .preprocess(firstValue, z.unknown())
    .transform((value) => value === '1'),
});

/**
 * Parse how the results are shown from the page's search params. Anything
 * missing or invalid falls back to its default; this never throws.
 */
export function parseExplorerViewState(
  raw: RawSearchParams,
): ExplorerViewState {
  const result = ExplorerViewStateSchema.safeParse(raw);

  return result.success ? result.data : { ...DEFAULT_EXPLORER_VIEW_STATE };
}

/**
 * The whole explorer URL: the filters, then every view-state value that is
 * not its default, always in the same order.
 */
export function buildExplorerParams(
  filters: PracticeFilters,
  view: ExplorerViewState,
): URLSearchParams {
  const params = buildPracticeFilterParams(filters);
  const defaults = DEFAULT_EXPLORER_VIEW_STATE;

  if (view.view !== defaults.view && view.view !== null) {
    params.set('view', view.view);
  }

  if (view.sort !== defaults.sort) params.set('sort', view.sort);
  if (view.dir !== defaults.dir) params.set('dir', view.dir);
  if (view.page > defaults.page) params.set('page', String(view.page));
  if (view.selected) params.set('selected', view.selected);
  if (view.area) params.set('area', '1');

  return params;
}
