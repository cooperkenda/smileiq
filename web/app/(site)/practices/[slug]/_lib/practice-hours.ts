/** The week in display order: the `hours` JSON's keys. */
export const HOURS_DAYS = [
  'mon',
  'tue',
  'wed',
  'thu',
  'fri',
  'sat',
  'sun',
] as const;

export type HoursDay = (typeof HOURS_DAYS)[number];

export interface DayHours {
  day: HoursDay;
  /** Open and close times as stored, e.g. `['08:00', '17:00']`. Empty: closed. */
  ranges: [string, string][];
}

/**
 * Reads a practice's `hours` JSON, `{ "mon": [["08:00", "17:00"], ...], ... }`,
 * into one entry per day of the week. A missing or empty day is closed.
 * Returns null when no hours are recorded at all (null, or not an object).
 * Tolerates malformed entries from enrichment runs: anything that is not a
 * pair of strings is dropped.
 */
export function parsePracticeHours(hours: unknown): DayHours[] | null {
  if (hours == null || typeof hours !== 'object' || Array.isArray(hours)) {
    return null;
  }

  const byDay = hours as Record<string, unknown>;

  return HOURS_DAYS.map((day) => {
    const ranges = byDay[day];

    return {
      day,
      ranges: Array.isArray(ranges)
        ? ranges.flatMap((range): [string, string][] => {
            if (!Array.isArray(range) || range.length < 2) return [];

            const [open, close] = range as unknown[];

            return typeof open === 'string' && typeof close === 'string'
              ? [[open, close]]
              : [];
          })
        : [],
    };
  });
}
