'use client';

import { useSyncExternalStore } from 'react';

const noop = () => () => undefined;

const DATE = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
});

const DATE_TIME = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
  hour: 'numeric',
  minute: '2-digit',
});

/**
 * A date or time in the viewer's own time zone (the admin area belongs to
 * no farm, so there is no farm time zone to read). The server and the
 * hydration pass render nothing (they cannot know the zone), then the
 * browser fills it in, without an effect.
 */
export function AdminTime({
  value,
  withTime = false,
  dateOnly = false,
}: {
  value: string | null | undefined;
  withTime?: boolean;
  /** `value` is a calendar date (`YYYY-MM-DD`, a due or completion date):
   * read it as that day wherever the viewer is, never shifted by UTC. */
  dateOnly?: boolean;
}) {
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );

  if (!value) return null;
  // A bare date parses as UTC midnight; with a time and no zone it parses
  // as local midnight, so the day never slips back west of Greenwich.
  const date = new Date(
    dateOnly && /^\d{4}-\d{2}-\d{2}$/.test(value) ? `${value}T00:00:00` : value,
  );
  if (Number.isNaN(date.getTime())) return null;

  return (
    <time dateTime={value} className="tabular-nums">
      {hydrated ? (withTime ? DATE_TIME : DATE).format(date) : ' '}
    </time>
  );
}
