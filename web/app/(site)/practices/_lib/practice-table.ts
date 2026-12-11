import type {
  PracticePoint,
  PracticeSortColumn,
  SortDirection,
} from './practice-point';

/**
 * Sorting and paging for the explorer's table view. Pure and client-safe:
 * the table re-sorts and re-pages the points it already has, without asking
 * the server.
 */

// One fixed locale, so the server render and the browser sort alike whatever
// their own locales are. Case does not matter, accents do, and digits compare
// as numbers ("Suite 2" before "Suite 10").
const collator = new Intl.Collator('en-CA', {
  sensitivity: 'accent',
  numeric: true,
});

/** What a column sorts on. Null is "no value" and always sorts last. */
type SortKey = string | number | null;

function textKey(value: string | null | undefined): SortKey {
  const trimmed = value?.trim();

  return trimmed ? trimmed : null;
}

function numberKey(value: number | null): SortKey {
  return value !== null && Number.isFinite(value) ? value : null;
}

function timeKey(value: string | null): SortKey {
  return value ? numberKey(Date.parse(value)) : null;
}

function sortKey(point: PracticePoint, sort: PracticeSortColumn): SortKey {
  switch (sort) {
    case 'name':
      return textKey(point.name);
    case 'city':
      return textKey(point.city);
    case 'state':
      return textKey(point.state);
    case 'ownership':
      return textKey(point.ownershipType);
    case 'dso':
      return textKey(point.dso?.name);
    case 'dentists':
      return numberKey(point.dentistCount);
    case 'verified':
      return timeKey(point.lastVerifiedAt);
  }
}

function compareKeys(a: SortKey, b: SortKey): number {
  if (typeof a === 'string' && typeof b === 'string') {
    return collator.compare(a, b);
  }

  if (typeof a === 'number' && typeof b === 'number') return a - b;

  return 0;
}

/**
 * The points in table order, as a new array. Rows without a value in the
 * sorted column come last in both directions. Rows that tie are ordered by
 * name, then id, always ascending, so the order is the same on every render.
 */
export function sortPracticePoints(
  points: PracticePoint[],
  sort: PracticeSortColumn,
  dir: SortDirection,
): PracticePoint[] {
  const sign = dir === 'desc' ? -1 : 1;

  return points
    .map((point) => ({ point, key: sortKey(point, sort) }))
    .sort((a, b) => {
      if (a.key === null || b.key === null) {
        // Not multiplied by `sign`: the empty rows stay at the bottom.
        if (a.key !== b.key) return a.key === null ? 1 : -1;
      } else {
        const byColumn = compareKeys(a.key, b.key) * sign;

        if (byColumn !== 0) return byColumn;
      }

      return (
        collator.compare(a.point.name, b.point.name) ||
        (a.point.id < b.point.id ? -1 : a.point.id > b.point.id ? 1 : 0)
      );
    })
    .map(({ point }) => point);
}

/**
 * One page of a list. A page out of range is clamped to the nearest real
 * one, so a stale `?page=9` shows the last page rather than nothing. `from`
 * and `to` are the 1-based positions of the first and last item shown, both
 * 0 for an empty list. `pageCount` is at least 1.
 */
export function paginate<T>(
  items: T[],
  page: number,
  pageSize: number,
): {
  items: T[];
  page: number;
  pageCount: number;
  from: number;
  to: number;
  total: number;
} {
  const total = items.length;
  const size = Number.isFinite(pageSize)
    ? Math.max(1, Math.floor(pageSize))
    : 1;
  const pageCount = Math.max(1, Math.ceil(total / size));
  const wanted = Number.isFinite(page) ? Math.floor(page) : 1;
  const current = Math.min(Math.max(1, wanted), pageCount);
  const start = (current - 1) * size;
  const end = Math.min(start + size, total);

  return {
    items: items.slice(start, end),
    page: current,
    pageCount,
    from: total === 0 ? 0 : start + 1,
    to: end,
    total,
  };
}
