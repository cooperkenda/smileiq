import { titleCase } from '~/lib/format';

import {
  type BulkFeedRow,
  FEED_TIME_ZONE,
  type PracticeEventRecord,
  dayKey,
} from './recent-changes';

/**
 * What the feed says about a row, as translation keys and values (the
 * components hand them to `Trans`), where a row links, and its day and time
 * labels. Pure: the clock and the time zone are arguments.
 */

/** A key under `site:overview.changes.` and the values it interpolates. */
export interface ChangeCopy {
  key: string;
  values?: Record<string, string | number>;
}

/** "Now owned by X", "Marked closed", "Added", "Details refreshed". */
export function describeEvent(event: PracticeEventRecord): ChangeCopy {
  switch (event.type) {
    case 'added':
      return event.newDso
        ? { key: 'event.addedDso', values: { dso: event.newDso.name } }
        : { key: 'event.added' };

    case 'ownership_changed': {
      const { oldDso, newDso } = event;

      if (newDso && oldDso && oldDso.id !== newDso.id) {
        return {
          key: 'event.ownerChanged',
          values: { dso: newDso.name, previous: oldDso.name },
        };
      }

      if (newDso && !oldDso) {
        return { key: 'event.nowOwnedBy', values: { dso: newDso.name } };
      }

      if (event.newOwnershipType === 'independent') {
        return oldDso
          ? { key: 'event.independentFrom', values: { previous: oldDso.name } }
          : { key: 'event.nowIndependent' };
      }

      if (event.newOwnershipType === 'dso') return { key: 'event.nowDso' };

      if (event.newOwnershipType === 'group') return { key: 'event.nowGroup' };

      return { key: 'event.ownershipUnknown' };
    }

    case 'status_changed':
      if (event.newStatus === 'closed') return { key: 'event.closed' };

      if (
        event.newStatus === 'active' &&
        (event.oldStatus === 'closed' || event.oldStatus === 'inactive')
      ) {
        return { key: 'event.reopened' };
      }

      if (event.newStatus === 'inactive') return { key: 'event.inactive' };

      if (event.newStatus === 'active') return { key: 'event.active' };

      return { key: 'event.statusUnknown' };

    case 'researched':
      return { key: 'event.researched' };
  }
}

/** "Passion Dental Group: 70 practices added", "48 practices added". */
export function describeBulk(row: BulkFeedRow): ChangeCopy {
  const count = { count: row.count };

  switch (row.type) {
    case 'added':
      return row.dso
        ? { key: 'bulk.addedDso', values: { ...count, dso: row.dso.name } }
        : { key: 'bulk.added', values: count };

    case 'ownership_changed':
      return row.dso
        ? { key: 'bulk.nowOwnedBy', values: { ...count, dso: row.dso.name } }
        : { key: 'bulk.ownership', values: count };

    case 'status_changed':
      return row.newStatus === 'closed'
        ? { key: 'bulk.closed', values: count }
        : { key: 'bulk.status', values: count };

    case 'researched':
      return { key: 'bulk.researched', values: count };
  }
}

/** A practice's profile, or nothing for a practice without a slug. */
export function practiceHref(practice: { slug: string | null }): string | null {
  return practice.slug
    ? `/practices/${encodeURIComponent(practice.slug)}`
    : null;
}

/**
 * Where a bulk row leads: the DSO's page when the practices joined one,
 * else the practices list narrowed to their one province, else the list.
 */
export function bulkHref(row: BulkFeedRow): string {
  if (row.dso?.slug) return `/dsos/${encodeURIComponent(row.dso.slug)}`;

  if (row.states.length === 1) {
    return `/practices?state=${encodeURIComponent(row.states[0]!)}`;
  }

  return '/practices';
}

/** A loader tag as it reads: "ada_find_a_dentist" to "Ada Find A Dentist". */
export function sourceLabel(source: string | null): string | null {
  return source ? titleCase(source) : null;
}

/** The day before a `YYYY-MM-DD` day. */
function previousDay(day: string): string {
  const date = new Date(`${day}T00:00:00Z`);

  date.setUTCDate(date.getUTCDate() - 1);

  return date.toISOString().slice(0, 10);
}

/** A day heading: today, yesterday, or "Tuesday, December 8" (+ the year when not this year). */
export function dayLabel(
  day: string,
  now: Date,
  timeZone: string = FEED_TIME_ZONE,
): { key: 'today' | 'yesterday' } | { text: string } {
  const today = dayKey(now, timeZone);

  if (day === today) return { key: 'today' };

  if (day === previousDay(today)) return { key: 'yesterday' };

  // Noon UTC is the same calendar day in every zone of the Americas.
  const date = new Date(`${day}T12:00:00Z`);

  return {
    text: new Intl.DateTimeFormat('en-CA', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: day.slice(0, 4) === today.slice(0, 4) ? undefined : 'numeric',
      timeZone: 'UTC',
    }).format(date),
  };
}

const relativeFormat = new Intl.RelativeTimeFormat('en-CA', {
  numeric: 'auto',
  style: 'short',
});

/**
 * A row's time: relative today ("now", "5 mins ago", "3 hrs ago"), the time
 * of day on an earlier day ("10:02 a.m.", under that day's heading).
 */
export function eventTimeLabel(
  occurredAt: string,
  now: Date,
  timeZone: string = FEED_TIME_ZONE,
): string {
  const date = new Date(occurredAt);

  if (dayKey(date, timeZone) === dayKey(now, timeZone)) {
    const minutes = Math.max(
      0,
      Math.floor((now.getTime() - date.getTime()) / 60_000),
    );

    if (minutes < 1) return relativeFormat.format(0, 'second');

    if (minutes < 60) return relativeFormat.format(-minutes, 'minute');

    return relativeFormat.format(-Math.floor(minutes / 60), 'hour');
  }

  return new Intl.DateTimeFormat('en-CA', {
    hour: 'numeric',
    minute: '2-digit',
    timeZone,
  }).format(date);
}
