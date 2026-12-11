/**
 * Shared shapes for the practices explorer (the map-first `/practices` page).
 * Client-safe: types and constants only, no server imports.
 *
 * Three areas build against this file, so change it deliberately:
 * - `_lib/server/practices.loader.ts` produces `PracticePointsResult`
 * - `_components/practices-map*.tsx` takes `PracticesMapProps`
 * - `_components/practices-explorer.tsx` and its panels consume both
 */

export const OWNERSHIP_TYPES = [
  'independent',
  'group',
  'dso',
  'unknown',
] as const;

export type OwnershipType = (typeof OWNERSHIP_TYPES)[number];

/**
 * CSS custom property holding each ownership colour (defined in
 * `styles/shadcn-ui.css`). Tailwind classes exist too: `bg-ownership-dso`,
 * `text-ownership-group`, and so on. Use the variable inside Leaflet HTML
 * strings, where Tailwind classes are not scanned.
 */
export const OWNERSHIP_COLOR_VAR: Record<OwnershipType, string> = {
  independent: '--ownership-independent',
  group: '--ownership-group',
  dso: '--ownership-dso',
  unknown: '--ownership-unknown',
};

/** One practice, with everything the pin, the list row and the card show. */
export interface PracticePoint {
  id: string;
  slug: string | null;
  name: string;
  ownershipType: OwnershipType;
  /** `practice_status` enum value: active, inactive, closed, unknown. */
  status: string;
  dso: { id: string; name: string; slug: string | null } | null;

  addressLine1: string | null;
  city: string | null;
  /** Province or state code, for example `AB`. */
  state: string | null;
  postalCode: string | null;
  /** Null when the practice has not been geocoded; such a point has no pin. */
  latitude: number | null;
  longitude: number | null;

  /** Bare domain, falling back to the website URL, for the favicon. */
  domain: string | null;
  website: string | null;
  phone: string | null;

  dentistCount: number | null;
  operatoryCount: number | null;
  openedYear: number | null;
  acceptingNewPatients: boolean | null;
  specialties: string[];
  /** Name of the current practice management system, if detected. */
  currentPms: string | null;

  /** Most recent review snapshot, preferring Google. */
  rating: {
    platform: string;
    rating: number | null;
    reviewCount: number | null;
  } | null;
  /**
   * The person to contact: the practice's owning or longest-listed current
   * provider, else an individual owner on record. Null when none is known.
   */
  keyContact: {
    name: string;
    /** As recorded, for example "Associate dentist". Null when unknown. */
    role: string | null;
    isOwner: boolean;
  } | null;
  /** Most recent growth signal. */
  latestSignal: {
    type: string;
    title: string | null;
    occurredAt: string | null;
  } | null;

  lastVerifiedAt: string | null;
}

/** What `loadPracticePoints` returns. */
export interface PracticePointsResult {
  /** Every practice matching the filters, mapped or not, up to the cap. */
  points: PracticePoint[];
  /** Matching practices in the database, before the cap. */
  total: number;
  /** True when `points` was cut off at the cap. */
  capped: boolean;
}

/**
 * URL-driven data filters. An empty string or empty array means "not
 * filtered". Values inside one facet are OR-ed; facets are AND-ed together.
 * URL params: `q`, and repeated `state`, `ownership`, `dso`, `specialty`.
 */
export interface PracticeFilters {
  q: string;
  /** Province or state codes. */
  states: string[];
  ownership: OwnershipType[];
  /** DSO ids. */
  dsos: string[];
  specialties: string[];
}

/** One selectable value in a filter group, with how many practices have it. */
export interface FacetOption {
  value: string;
  /** Display name when it differs from `value` (a DSO's name for its id). */
  label?: string;
  count: number;
}

/**
 * Counts for the filter rail, from `loadPracticeFacets`. Each facet is
 * counted with every OTHER active filter applied but not its own, so the
 * number beside an option is what selecting it would give. A facet with no
 * options has no data behind it and its filter group is hidden.
 */
export interface PracticeFacets {
  ownership: FacetOption[];
  states: FacetOption[];
  dsos: FacetOption[];
  specialties: FacetOption[];
}

export const EXPLORER_VIEWS = ['split', 'table', 'map'] as const;

export type ExplorerView = (typeof EXPLORER_VIEWS)[number];

export const PRACTICE_SORT_COLUMNS = [
  'name',
  'city',
  'state',
  'ownership',
  'dso',
  'dentists',
  'verified',
] as const;

export type PracticeSortColumn = (typeof PRACTICE_SORT_COLUMNS)[number];

export type SortDirection = 'asc' | 'desc';

/** Rows per page in the table view. */
export const PRACTICE_PAGE_SIZE = 25;

/**
 * URL-driven view state: everything about how results are shown, as opposed
 * to which results match. URL params: `view`, `sort`, `dir`, `page`,
 * `selected`, `area`. Changing any of these never needs new data from the
 * server.
 */
export interface ExplorerViewState {
  /** Null means "not chosen": split on wide screens, table on a phone. */
  view: ExplorerView | null;
  sort: PracticeSortColumn;
  dir: SortDirection;
  /** 1-based. */
  page: number;
  /** Id of the practice open in the preview drawer. */
  selected: string | null;
  /** When true, the table lists only practices inside the visible map area. */
  area: boolean;
}

/** Choices for the filter controls, from `loadPracticeFilterOptions`. */
export interface PracticeFilterOptions {
  states: string[];
  dsos: { id: string; name: string }[];
  specialties: string[];
}

/** The visible map rectangle, in degrees. */
export interface MapBounds {
  south: number;
  west: number;
  north: number;
  east: number;
}

/** A point that has coordinates, so it can be drawn. */
export type MappedPracticePoint = PracticePoint & {
  latitude: number;
  longitude: number;
};

/**
 * Copy the map needs, already translated by its parent. The map component
 * never reads the locale files itself.
 */
export interface PracticesMapLabels {
  myLocation: string;
  yourLocation: string;
  satellite: string;
  zoomIn: string;
  zoomOut: string;
  locationBlocked: string;
  locationTimeout: string;
  locationUnavailable: string;
  locationUnsupported: string;
  /** Accessible name for a cluster bubble, for example "12 practices". */
  clusterLabel?: (count: number) => string;
  /** Quick save button names, for example "Save Alpen Dental to a list". */
  quickSave?: (practiceName: string) => string;
  quickSaved?: (practiceName: string) => string;
}

export interface PracticesMapProps {
  /** Points to draw. Only mapped points are passed. */
  points: MappedPracticePoint[];
  /** The practice whose pin is highlighted, or null. */
  selectedId: string | null;
  /** A pin was clicked (id) or the empty map was clicked (null). */
  onSelect: (id: string | null) => void;
  /** Fires once the map is ready and after every pan or zoom ends. */
  onBoundsChange: (bounds: MapBounds) => void;
  /**
   * Quick save. When given, each logo pin shows a small "+" button that calls
   * this with the practice id; a practice in `savedIds` shows a check instead
   * and the button is inert. The parent does the saving.
   */
  onQuickSave?: (id: string) => void;
  /** Practices already in one of the user's lists. */
  savedIds?: ReadonlySet<string>;
  /** Practices whose quick save is in flight: their button shows as busy. */
  savingIds?: ReadonlySet<string>;
  labels: PracticesMapLabels;
  /**
   * Pixels of the map covered by floating UI on each side, so fitting and
   * panning keep pins out from under the panels.
   */
  inset?: { top: number; right: number; bottom: number; left: number };
  className?: string;
}

/** Ownership mix of a set of points, for the stats strip. */
export interface OwnershipSummary {
  total: number;
  counts: Record<OwnershipType, number>;
  /** Fraction of `total`, 0 to 1. All zero when `total` is 0. */
  shares: Record<OwnershipType, number>;
}
