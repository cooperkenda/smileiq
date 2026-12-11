import type { Database } from '~/lib/database.types';

/**
 * The overview's "Recent changes" feed, as pure data: the URL params it
 * reads, how raw practice events collapse into feed rows (a bulk load is
 * one row, not seventy), how rows fall into days, and which page of rows
 * to show. No React, no server imports.
 *
 * A feed row is a discriminated union on `kind`, so a later source of rows
 * (a saved search's new matches) is one more member and one more renderer.
 */

export type PracticeEventType =
  Database['public']['Enums']['practice_event_type'];

type OwnershipType = Database['public']['Enums']['ownership_type'];

type PracticeStatus = Database['public']['Enums']['practice_status'];

/** The filter chips, in order. `all` is no filter. */
export const RECENT_CHANGE_FILTERS = [
  'all',
  'added',
  'ownership',
  'status',
  'researched',
] as const;

export type RecentChangeFilter = (typeof RECENT_CHANGE_FILTERS)[number];

/** The event types each chip shows; `all` reads every type. */
export const FILTER_EVENT_TYPES: Record<
  Exclude<RecentChangeFilter, 'all'>,
  PracticeEventType[]
> = {
  added: ['added'],
  ownership: ['ownership_changed'],
  status: ['status_changed'],
  researched: ['researched'],
};

/** Rows on the first page, and how many more each "Show more" adds. */
export const FEED_PAGE_SIZE = 15;

/** The most rows a URL can ask for, so a crafted link cannot read it all. */
export const FEED_MAX_ROWS = 300;

/**
 * Events from one bulk source on one day collapse into one row from this
 * many on. Fewer stay as separate rows: three practices of a DSO opening on
 * one day are three pieces of news.
 */
export const BULK_THRESHOLD = 5;

/**
 * The zone the server counts days in: which day's bulk load an event
 * belongs to, and the feed's days until the browser has hydrated and the
 * viewer's own zone takes over (`RecentChangesDays`). Fixed, so the
 * server's own zone (UTC on a host) never moves an evening change into
 * tomorrow.
 */
export const FEED_TIME_ZONE = 'America/Toronto';

/** The URL params of the feed, beside the page's other params. */
export const FEED_PARAMS = { filter: 'changes', rows: 'changes_rows' } as const;

export interface RecentChangesParams {
  filter: RecentChangeFilter;
  /** Rows to show: a multiple of the page size, at least one page. */
  rows: number;
}

type RawSearchParams = Record<string, string | string[] | undefined>;

function firstValue(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

/** The feed's filter and row count from the page's search params. */
export function parseRecentChangesParams(
  raw: RawSearchParams,
): RecentChangesParams {
  const filterValue = firstValue(raw[FEED_PARAMS.filter]);

  const filter = RECENT_CHANGE_FILTERS.find((value) => value === filterValue);

  const rowsValue = Number.parseInt(
    firstValue(raw[FEED_PARAMS.rows]) ?? '',
    10,
  );

  const rows = Number.isFinite(rowsValue)
    ? Math.min(
        FEED_MAX_ROWS,
        Math.max(
          FEED_PAGE_SIZE,
          Math.ceil(rowsValue / FEED_PAGE_SIZE) * FEED_PAGE_SIZE,
        ),
      )
    : FEED_PAGE_SIZE;

  return { filter: filter ?? 'all', rows };
}

/**
 * The overview's URL for a feed state: the defaults are left out, so the
 * plain overview is `/`. The links keep the scroll position (`scroll`
 * off), so no anchor is needed.
 */
export function recentChangesHref(params: RecentChangesParams): string {
  const search = new URLSearchParams();

  if (params.filter !== 'all') search.set(FEED_PARAMS.filter, params.filter);

  if (params.rows > FEED_PAGE_SIZE) {
    search.set(FEED_PARAMS.rows, String(params.rows));
  }

  const query = search.toString();

  return query ? `/?${query}` : '/';
}

export interface DsoRef {
  id: string;
  name: string;
  slug: string | null;
}

export interface EventPractice {
  id: string;
  name: string;
  slug: string | null;
  city: string | null;
  state: string | null;
  /** The bare domain, or the website when no domain is recorded. */
  domain: string | null;
}

/** One practice event as the feed reads it. */
export interface PracticeEventRecord {
  id: string;
  type: PracticeEventType;
  occurredAt: string;
  practice: EventPractice;
  oldOwnershipType: OwnershipType | null;
  newOwnershipType: OwnershipType | null;
  oldDso: DsoRef | null;
  newDso: DsoRef | null;
  oldStatus: PracticeStatus | null;
  newStatus: PracticeStatus | null;
  /** The loader that made the change, when it said (`details.source`). */
  source: string | null;
}

/** One change to one practice. */
export interface EventFeedRow {
  kind: 'event';
  key: string;
  day: string;
  occurredAt: string;
  event: PracticeEventRecord;
}

/** Many changes of one kind from one bulk source on one day. */
export interface BulkFeedRow {
  kind: 'bulk';
  key: string;
  day: string;
  /** The newest event of the group. */
  occurredAt: string;
  type: PracticeEventType;
  count: number;
  /** The DSO the practices joined (added with a DSO, or now owned by it). */
  dso: DsoRef | null;
  source: string | null;
  /** status_changed groups only: the status they all moved to. */
  newStatus: PracticeStatus | null;
  /** The one city and province every practice shares, if they do. */
  place: { city: string | null; state: string | null } | null;
  /** The distinct provinces of the practices, sorted. */
  states: string[];
}

export type FeedRow = EventFeedRow | BulkFeedRow;

export interface FeedDay {
  /** `YYYY-MM-DD` in the feed's time zone. */
  day: string;
  rows: FeedRow[];
}

const dayFormatters = new Map<string, Intl.DateTimeFormat>();

/** `YYYY-MM-DD` of an instant in a time zone. */
export function dayKey(value: string | Date, timeZone: string): string {
  let formatter = dayFormatters.get(timeZone);

  if (!formatter) {
    // en-CA formats a numeric date as YYYY-MM-DD.
    formatter = new Intl.DateTimeFormat('en-CA', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      timeZone,
    });

    dayFormatters.set(timeZone, formatter);
  }

  return formatter.format(typeof value === 'string' ? new Date(value) : value);
}

/**
 * The bulk source an event belongs to: the DSO a practice arrived with or
 * moved to, else the loader that tagged it, else the type alone (a day's
 * untagged additions are one load more often than not).
 */
function bulkScope(event: PracticeEventRecord): string {
  const tag = event.source ? `source:${event.source}` : 'untagged';

  switch (event.type) {
    case 'added':
    case 'ownership_changed':
      return event.newDso ? `dso:${event.newDso.id}` : tag;
    case 'status_changed':
      return `status:${event.newStatus ?? 'none'}|${tag}`;
    default:
      return tag;
  }
}

function newestFirst(a: { occurredAt: string }, b: { occurredAt: string }) {
  return a.occurredAt < b.occurredAt ? 1 : a.occurredAt > b.occurredAt ? -1 : 0;
}

function bulkRow(key: string, events: PracticeEventRecord[]): BulkFeedRow {
  const sorted = [...events].sort(newestFirst);
  const first = sorted[0]!;

  const places = new Set(
    sorted.map(
      (event) => `${event.practice.city ?? ''}|${event.practice.state ?? ''}`,
    ),
  );

  const states = [
    ...new Set(
      sorted
        .map((event) => event.practice.state)
        .filter((state): state is string => Boolean(state)),
    ),
  ].sort();

  return {
    kind: 'bulk',
    key,
    day: key.split('|')[0]!,
    occurredAt: first.occurredAt,
    type: first.type,
    count: sorted.length,
    dso:
      first.type === 'added' || first.type === 'ownership_changed'
        ? first.newDso
        : null,
    source: first.source,
    newStatus: first.type === 'status_changed' ? first.newStatus : null,
    place:
      places.size === 1 && (first.practice.city || first.practice.state)
        ? { city: first.practice.city, state: first.practice.state }
        : null,
    states,
  };
}

/**
 * Events (any order) to feed rows, newest first. Events of one type from
 * one bulk source (`bulkScope`) on one day collapse into a single bulk row
 * once there are `threshold` of them; the rest stay one row each. A bulk
 * row sorts by its newest event.
 */
export function groupPracticeEvents(
  events: PracticeEventRecord[],
  {
    timeZone = FEED_TIME_ZONE,
    threshold = BULK_THRESHOLD,
  }: { timeZone?: string; threshold?: number } = {},
): FeedRow[] {
  const buckets = new Map<string, PracticeEventRecord[]>();

  for (const event of events) {
    const key = `${dayKey(event.occurredAt, timeZone)}|${event.type}|${bulkScope(event)}`;
    const bucket = buckets.get(key);

    if (bucket) bucket.push(event);
    else buckets.set(key, [event]);
  }

  const rows: FeedRow[] = [];

  for (const [key, bucket] of buckets) {
    if (bucket.length >= threshold) {
      rows.push(bulkRow(key, bucket));
      continue;
    }

    for (const event of bucket) {
      rows.push({
        kind: 'event',
        key: event.id,
        day: key.split('|')[0]!,
        occurredAt: event.occurredAt,
        event,
      });
    }
  }

  // Ties (a bulk insert shares one timestamp) fall back to the key, so the
  // server and a re-render always agree on the order.
  return rows.sort(
    (a, b) => newestFirst(a, b) || (a.key < b.key ? -1 : a.key > b.key ? 1 : 0),
  );
}

/**
 * Rows (newest first) into days in a time zone (the viewer's, once the
 * browser knows it), newest day first, keeping row order. A bulk row falls
 * on the day of its newest event.
 */
export function groupRowsByDay(
  rows: FeedRow[],
  timeZone: string = FEED_TIME_ZONE,
): FeedDay[] {
  const days: FeedDay[] = [];

  for (const row of rows) {
    const day = dayKey(row.occurredAt, timeZone);
    const last = days.at(-1);

    if (last?.day === day) last.rows.push(row);
    else days.push({ day, rows: [row] });
  }

  return days;
}

/**
 * The page of rows to show from what has been read so far. Events are read
 * newest first in batches, so the rows of the oldest day read may still be
 * missing events (a bulk row's count would be short, or a group not formed
 * yet): only rows of newer days count as final until every event is read.
 *
 * `ready` is false while more events must be read to fill the page.
 */
export function takeFeedPage(
  rows: FeedRow[],
  {
    limit,
    exhausted,
    oldestDayRead,
  }: { limit: number; exhausted: boolean; oldestDayRead: string | null },
): { rows: FeedRow[]; hasMore: boolean; ready: boolean } {
  const final = exhausted
    ? rows
    : rows.filter((row) => oldestDayRead !== null && row.day > oldestDayRead);

  if (final.length > limit) {
    return { rows: final.slice(0, limit), hasMore: true, ready: true };
  }

  if (exhausted) return { rows: final, hasMore: false, ready: true };

  return { rows: final, hasMore: true, ready: false };
}
