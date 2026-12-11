import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import {
  FEED_TIME_ZONE,
  FILTER_EVENT_TYPES,
  type FeedRow,
  type PracticeEventRecord,
  type RecentChangeFilter,
  dayKey,
  groupPracticeEvents,
  takeFeedPage,
} from '../recent-changes';

export interface RecentChanges {
  rows: FeedRow[];
  hasMore: boolean;
  /** When the events were read: the "now" of the relative times. */
  readAt: string;
}

/** Events read per request. */
const BATCH_SIZE = 250;

/**
 * The most events one page load reads. A bulk load bigger than this on the
 * oldest day reached shows with the rows before it and "Show more".
 */
const MAX_EVENTS = 2_000;

const EVENT_COLUMNS = `
  id, event_type, occurred_at,
  old_ownership_type, new_ownership_type, old_status, new_status, details,
  practice:practices!practice_events_practice_id_fkey (id, name, slug, city, state, domain, website),
  old_dso:dsos!practice_events_old_dso_id_fkey (id, name, slug),
  new_dso:dsos!practice_events_new_dso_id_fkey (id, name, slug)
`;

/**
 * The newest `limit` feed rows for a filter. Events are read newest first
 * in batches and grouped (`groupPracticeEvents`) until the page is full:
 * a bulk load of seventy practices is one row, so one page can take many
 * events (`takeFeedPage` says when the rows are final).
 */
export const loadRecentChanges = cache(
  async (filter: RecentChangeFilter, limit: number): Promise<RecentChanges> => {
    const client = getSupabaseServerClient<Database>();
    const readAt = new Date().toISOString();
    const events: PracticeEventRecord[] = [];

    for (let offset = 0; offset < MAX_EVENTS; offset += BATCH_SIZE) {
      let query = client
        .from('practice_events')
        .select(EVENT_COLUMNS)
        .order('occurred_at', { ascending: false })
        .order('id', { ascending: false })
        .range(offset, offset + BATCH_SIZE - 1);

      if (filter !== 'all') {
        query = query.in('event_type', FILTER_EVENT_TYPES[filter]);
      }

      const { data, error } = await query;

      if (error) throw error;

      for (const row of data ?? []) {
        const record = toEventRecord(row);

        if (record) events.push(record);
      }

      const exhausted = (data ?? []).length < BATCH_SIZE;
      // At the cap, what has been read is shown as it stands.
      const atCap = offset + BATCH_SIZE >= MAX_EVENTS;
      const oldest = events.at(-1);

      const page = takeFeedPage(groupPracticeEvents(events), {
        limit,
        exhausted: exhausted || atCap,
        oldestDayRead: oldest
          ? dayKey(oldest.occurredAt, FEED_TIME_ZONE)
          : null,
      });

      if (page.ready) {
        return {
          rows: page.rows,
          hasMore: page.hasMore || !exhausted,
          readAt,
        };
      }
    }

    return { rows: [], hasMore: false, readAt };
  },
);

type EventRow = {
  id: string;
  event_type: PracticeEventRecord['type'];
  occurred_at: string;
  old_ownership_type: PracticeEventRecord['oldOwnershipType'];
  new_ownership_type: PracticeEventRecord['newOwnershipType'];
  old_status: PracticeEventRecord['oldStatus'];
  new_status: PracticeEventRecord['newStatus'];
  details: unknown;
  practice: {
    id: string;
    name: string;
    slug: string | null;
    city: string | null;
    state: string | null;
    domain: string | null;
    website: string | null;
  } | null;
  old_dso: { id: string; name: string; slug: string | null } | null;
  new_dso: { id: string; name: string; slug: string | null } | null;
};

/** A row as PostgREST returns it, as the feed reads it. */
function toEventRecord(row: EventRow): PracticeEventRecord | null {
  // The practice is never missing (the event cascades with it), but the
  // embed is typed as nullable.
  if (!row.practice) return null;

  const details =
    row.details &&
    typeof row.details === 'object' &&
    !Array.isArray(row.details)
      ? (row.details as Record<string, unknown>)
      : {};

  return {
    id: row.id,
    type: row.event_type,
    occurredAt: row.occurred_at,
    practice: {
      id: row.practice.id,
      name: row.practice.name,
      slug: row.practice.slug,
      city: row.practice.city,
      state: row.practice.state,
      domain: row.practice.domain ?? row.practice.website,
    },
    oldOwnershipType: row.old_ownership_type,
    newOwnershipType: row.new_ownership_type,
    oldDso: row.old_dso,
    newDso: row.new_dso,
    oldStatus: row.old_status,
    newStatus: row.new_status,
    source: typeof details.source === 'string' ? details.source : null,
  };
}
