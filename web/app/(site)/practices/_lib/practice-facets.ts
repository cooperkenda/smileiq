import {
  type FacetOption,
  OWNERSHIP_TYPES,
  type OwnershipType,
  type PracticeFacets,
  type PracticeFilters,
} from './practice-point';

/**
 * Counting for the filter rail. Pure and client-safe: the loader reads the
 * rows, this turns them into the number shown beside each option.
 */

/** The four facet columns of one practice. */
export interface PracticeFacetRow {
  ownershipType: OwnershipType;
  state: string | null;
  dsoId: string | null;
  specialties: string[];
}

type FacetSelections = Pick<
  PracticeFilters,
  'states' | 'ownership' | 'dsos' | 'specialties'
>;

// Same fixed locale as the table sort, so the server and the browser agree.
const collator = new Intl.Collator('en-CA', {
  sensitivity: 'accent',
  numeric: true,
});

function increment(counts: Map<string, number>, value: string): void {
  counts.set(value, (counts.get(value) ?? 0) + 1);
}

/**
 * Options that occur, plus the selected ones that do not: a ticked value
 * that the other filters have emptied stays, at zero, so it can be unticked.
 */
function toOptions(
  counts: Map<string, number>,
  selected: readonly string[],
): FacetOption[] {
  const options: FacetOption[] = [];

  for (const [value, count] of counts) {
    options.push({ value, count });
  }

  for (const value of selected) {
    if (!counts.has(value)) options.push({ value, count: 0 });
  }

  return options;
}

function byValue(a: FacetOption, b: FacetOption): number {
  return a.value < b.value ? -1 : a.value > b.value ? 1 : 0;
}

/** Most common first; equal counts by display name, then by value. */
function byCountThenName(a: FacetOption, b: FacetOption): number {
  return (
    b.count - a.count ||
    collator.compare(a.label ?? a.value, b.label ?? b.value) ||
    byValue(a, b)
  );
}

/**
 * Count every facet over `rows`, which the caller has already narrowed by
 * the search text.
 *
 * Each facet is counted with the OTHER facets' selections applied but not
 * its own, so the number beside an option is what ticking it would give
 * (values in one facet are OR-ed, so ticking a second state adds to the
 * first rather than narrowing it). A practice with several specialties
 * counts once under each.
 *
 * `dsoNames` maps a DSO id to its name; an id missing from it gets no label.
 */
export function countPracticeFacets(
  rows: readonly PracticeFacetRow[],
  selections: FacetSelections,
  dsoNames: ReadonlyMap<string, string>,
): PracticeFacets {
  const states = new Set(selections.states);
  const ownership = new Set<string>(selections.ownership);
  const dsos = new Set(selections.dsos);
  const specialties = new Set(selections.specialties);

  const counts = {
    ownership: new Map<string, number>(),
    states: new Map<string, number>(),
    dsos: new Map<string, number>(),
    specialties: new Map<string, number>(),
  };

  for (const row of rows) {
    // An empty selection matches everything, including rows with no value.
    const inStates =
      states.size === 0 || (row.state !== null && states.has(row.state));
    const inOwnership =
      ownership.size === 0 || ownership.has(row.ownershipType);
    const inDsos =
      dsos.size === 0 || (row.dsoId !== null && dsos.has(row.dsoId));
    const inSpecialties =
      specialties.size === 0 ||
      row.specialties.some((specialty) => specialties.has(specialty));

    if (inStates && inDsos && inSpecialties) {
      increment(counts.ownership, row.ownershipType);
    }

    if (row.state && inOwnership && inDsos && inSpecialties) {
      increment(counts.states, row.state);
    }

    if (row.dsoId && inOwnership && inStates && inSpecialties) {
      increment(counts.dsos, row.dsoId);
    }

    if (inOwnership && inStates && inDsos) {
      // A set, so a specialty listed twice on one practice counts once.
      for (const specialty of new Set(row.specialties)) {
        if (specialty) increment(counts.specialties, specialty);
      }
    }
  }

  const ownershipOptions = toOptions(counts.ownership, selections.ownership);

  return {
    // In the product's fixed order, not by count, so the legend never moves.
    ownership: OWNERSHIP_TYPES.flatMap(
      (type) => ownershipOptions.find((option) => option.value === type) ?? [],
    ),
    states: toOptions(counts.states, selections.states).sort(byValue),
    dsos: toOptions(counts.dsos, selections.dsos)
      .map((option) => {
        const label = dsoNames.get(option.value);

        return label === undefined ? option : { ...option, label };
      })
      .sort(byCountThenName),
    specialties: toOptions(counts.specialties, selections.specialties).sort(
      byCountThenName,
    ),
  };
}
