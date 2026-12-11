/**
 * The React-free rules behind `Picker` (`picker.tsx`): what a row looks
 * like to the filter, when the search header shows, and when a typed query
 * becomes a create row. Kept apart from the component so they unit test
 * without a DOM.
 */

/** One selectable row. `label` is what the filter and the create rule read. */
export interface PickerOptionData {
  value: string;
  label: string;
  /** Muted second line (a member's email, a serial number); also searched. */
  description?: string;
  disabled?: boolean;
}

/** Search shows only past this many options. */
export const PICKER_SEARCH_THRESHOLD = 7;

/**
 * Whether the search header renders: an explicit `searchable` wins, a
 * picker that can create always needs the box to type into, and otherwise
 * only a list longer than the threshold gets one.
 */
export function isPickerSearchable({
  optionCount,
  canCreate = false,
  searchable,
}: {
  optionCount: number;
  canCreate?: boolean;
  searchable?: boolean;
}): boolean {
  if (searchable !== undefined) return searchable;
  if (canCreate) return true;
  return optionCount > PICKER_SEARCH_THRESHOLD;
}

/** Case-insensitive substring match on the label, then the description. */
export function matchesPickerQuery(
  option: Pick<PickerOptionData, 'label' | 'description'>,
  query: string,
): boolean {
  const q = query.trim().toLowerCase();
  if (!q) return true;
  return (
    option.label.toLowerCase().includes(q) ||
    (option.description ?? '').toLowerCase().includes(q)
  );
}

export function filterPickerOptions<T extends PickerOptionData>(
  options: readonly T[],
  query: string,
  matcher: (option: T, query: string) => boolean = matchesPickerQuery,
): T[] {
  if (!query.trim()) return [...options];
  return options.filter((option) => matcher(option, query));
}

/**
 * The next single-select value after a row is picked: that row, or null
 * when the picker is `deselectable` and the row was already the value
 * (ticking it off clears the field).
 */
export function nextSinglePickerValue(
  current: string | null,
  picked: string,
  deselectable = false,
): string | null {
  return deselectable && picked === current ? null : picked;
}

/**
 * The trimmed query when it names something no option already has (by
 * label, case-insensitive), else null: the create row shows for it.
 */
export function pickerCreateQuery(
  options: readonly Pick<PickerOptionData, 'label'>[],
  query: string,
): string | null {
  const trimmed = query.trim();
  if (!trimmed) return null;
  const lower = trimmed.toLowerCase();
  return options.some((option) => option.label.toLowerCase() === lower)
    ? null
    : trimmed;
}
