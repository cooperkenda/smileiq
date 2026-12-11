import 'server-only';

import { cache } from 'react';

import type { PostgrestError, QueryData } from '@supabase/supabase-js';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import {
  type PracticeFacetRow,
  countPracticeFacets,
} from '~/(site)/practices/_lib/practice-facets';
import {
  buildPracticeFilterParams,
  parsePracticeFilters,
} from '~/(site)/practices/_lib/practice-filters';
import type {
  PracticeFacets,
  PracticeFilters,
  PracticePoint,
  PracticePointsResult,
} from '~/(site)/practices/_lib/practice-point';
import type { Database } from '~/lib/database.types';

/**
 * Cap on the points one request ships to the browser. The map clusters and
 * filters them client-side, so this bounds the page payload.
 */
export const PRACTICE_POINT_LIMIT = 2000;

/**
 * Safety stop for the facet scan, which reads four small columns of every
 * practice matching the search (PostgREST has no `group by` to count with).
 * Past this many rows the counts cover only the first ones read.
 */
const FACET_SCAN_LIMIT = 20000;

/**
 * One row per practice with only the newest related row of each kind. The
 * time series (reviews, signals) grow without bound, so each embed is ordered
 * and limited to one row per practice in `selectPracticeRows` rather than
 * fetched whole and reduced here. The same table is embedded twice, under two
 * aliases, where the pick needs two candidates.
 */
const PRACTICE_POINT_SELECT = `
  id, slug, name, ownership_type, status,
  address_line1, city, state, postal_code, latitude, longitude,
  domain, website, phone,
  provider_count_dentists, operatory_count, opened_year,
  accepting_new_patients, specialties, last_verified_at,
  dso:dsos(id, name, slug),
  current_pms:practice_technologies(technology:technologies!inner(name)),
  google_reviews:review_snapshots(platform, rating, review_count, captured_at),
  latest_reviews:review_snapshots(platform, rating, review_count, captured_at),
  dated_signals:growth_signals(signal_type, title, occurred_at, detected_at),
  undated_signals:growth_signals(signal_type, title, occurred_at, detected_at),
  contacts:practice_providers(role, is_owner, start_date, provider:providers!inner(full_name)),
  owner:owners(name, kind)
` as const;

type Client = ReturnType<typeof getSupabaseServerClient<Database>>;

/**
 * PostgREST's `or=(...)` filter is comma-delimited and treats parentheses and
 * `*`/`%` as grammar and wildcards. Strip those so user text cannot break or
 * widen the query.
 */
function sanitizeSearch(input: string): string {
  return input
    .replace(/[,()%*\\]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 100);
}

/**
 * One value of a PostgREST `in.(...)` list or a Postgres array literal,
 * quoted. Both are comma-delimited and share the same quoting. supabase-js
 * quotes a value only when it holds a comma or parenthesis and never escapes
 * a quote or backslash inside it, so text from the URL could split a value or
 * fail the request as malformed.
 */
function quoteListValue(value: string): string {
  return `"${value.replace(/[\\"]/g, '\\$&')}"`;
}

function quoteList(values: readonly string[]): string {
  return values.map(quoteListValue).join(',');
}

/** The `or=(...)` body matching the search text, or null for no search. */
function searchFilter(q: string): string | null {
  const search = sanitizeSearch(q);

  return search ? `name.ilike.%${search}%,city.ilike.%${search}%` : null;
}

function selectPracticeRows(
  client: Client,
  filters: PracticeFilters,
  range: { from: number; to: number; withCount: boolean },
) {
  let query = client.from('practices').select(PRACTICE_POINT_SELECT, {
    count: range.withCount ? 'exact' : undefined,
  });

  const search = searchFilter(filters.q);

  if (search) query = query.or(search);

  // Values inside one facet are OR-ed (`in`, array overlap); the facets are
  // AND-ed by being separate filters.
  if (filters.states.length > 0) {
    query = query.filter('state', 'in', `(${quoteList(filters.states)})`);
  }

  if (filters.ownership.length > 0) {
    query = query.filter(
      'ownership_type',
      'in',
      `(${quoteList(filters.ownership)})`,
    );
  }

  if (filters.dsos.length > 0) {
    query = query.filter('dso_id', 'in', `(${quoteList(filters.dsos)})`);
  }

  if (filters.specialties.length > 0) {
    query = query.filter(
      'specialties',
      'ov',
      `{${quoteList(filters.specialties)}}`,
    );
  }

  return (
    query
      // The current PMS: the inner join drops every non-PMS technology.
      .eq('current_pms.is_current', true)
      .eq('current_pms.technology.category', 'pms')
      .order('last_detected_at', {
        referencedTable: 'current_pms',
        ascending: false,
        nullsFirst: false,
      })
      .limit(1, { referencedTable: 'current_pms' })
      // Newest Google snapshot, and newest snapshot on any platform.
      .eq('google_reviews.platform', 'google')
      .order('captured_at', {
        referencedTable: 'google_reviews',
        ascending: false,
      })
      .limit(1, { referencedTable: 'google_reviews' })
      .order('captured_at', {
        referencedTable: 'latest_reviews',
        ascending: false,
      })
      .order('platform', { referencedTable: 'latest_reviews' })
      .limit(1, { referencedTable: 'latest_reviews' })
      // Newest signal with a known date, and newest one without. An ORDER BY
      // cannot say "occurred_at, else detected_at", so `pickLatestSignal`
      // compares the two candidates.
      .not('dated_signals.occurred_at', 'is', null)
      .order('occurred_at', {
        referencedTable: 'dated_signals',
        ascending: false,
      })
      .order('detected_at', {
        referencedTable: 'dated_signals',
        ascending: false,
      })
      .limit(1, { referencedTable: 'dated_signals' })
      .is('undated_signals.occurred_at', null)
      .order('detected_at', {
        referencedTable: 'undated_signals',
        ascending: false,
      })
      .limit(1, { referencedTable: 'undated_signals' })
      // Key contact: a current provider, owners first, then the longest listed.
      .is('contacts.end_date', null)
      .order('is_owner', { referencedTable: 'contacts', ascending: false })
      .order('start_date', {
        referencedTable: 'contacts',
        ascending: true,
        nullsFirst: false,
      })
      .limit(1, { referencedTable: 'contacts' })
      // `id` breaks ties between equal names so pages never overlap.
      .order('name')
      .order('id')
      .range(range.from, range.to)
  );
}

type PracticeRow = QueryData<ReturnType<typeof selectPracticeRows>>[number];
type SignalRow = PracticeRow['dated_signals'][number];

function signalTime(signal: SignalRow): number {
  return Date.parse(signal.occurred_at ?? signal.detected_at);
}

function pickLatestSignal(
  dated: SignalRow | undefined,
  undated: SignalRow | undefined,
): SignalRow | null {
  if (!dated || !undated) return dated ?? undated ?? null;

  return signalTime(undated) > signalTime(dated) ? undated : dated;
}

/**
 * The current provider picked by the query, else an individual owner. A
 * company owner is not a person to contact, so it is left out.
 */
function pickKeyContact(row: PracticeRow): PracticePoint['keyContact'] {
  const contact = row.contacts[0];

  if (contact) {
    return {
      name: contact.provider.full_name,
      role: contact.role,
      isOwner: contact.is_owner,
    };
  }

  if (row.owner?.kind === 'individual') {
    return { name: row.owner.name, role: null, isOwner: true };
  }

  return null;
}

function toPracticePoint(row: PracticeRow): PracticePoint {
  // Google is the platform every practice is most likely to have, so it wins
  // whenever present and ratings stay comparable across the list.
  const review = row.google_reviews[0] ?? row.latest_reviews[0];
  const signal = pickLatestSignal(row.dated_signals[0], row.undated_signals[0]);

  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    ownershipType: row.ownership_type,
    status: row.status,
    dso: row.dso,

    addressLine1: row.address_line1,
    city: row.city,
    state: row.state,
    postalCode: row.postal_code,
    latitude: row.latitude,
    longitude: row.longitude,

    domain: row.domain ?? row.website,
    website: row.website,
    phone: row.phone,

    dentistCount: row.provider_count_dentists,
    operatoryCount: row.operatory_count,
    openedYear: row.opened_year,
    acceptingNewPatients: row.accepting_new_patients,
    specialties: row.specialties,
    currentPms: row.current_pms[0]?.technology.name ?? null,

    rating: review
      ? {
          platform: review.platform,
          rating: review.rating,
          reviewCount: review.review_count,
        }
      : null,
    keyContact: pickKeyContact(row),
    latestSignal: signal
      ? {
          type: signal.signal_type,
          title: signal.title,
          occurredAt: signal.occurred_at,
        }
      : null,

    lastVerifiedAt: row.last_verified_at,
  };
}

interface Page<Row> {
  data: Row[] | null;
  count: number | null;
  error: PostgrestError | null;
}

/**
 * Read up to `limit` rows, page by page. The API caps every response at its
 * `max_rows` setting (1000 here) whatever limit is asked for, so one request
 * cannot be trusted to return everything. The exact count from the first
 * page says when to stop.
 */
async function fetchUpTo<Row>(
  limit: number,
  fetchPage: (range: {
    from: number;
    to: number;
    withCount: boolean;
  }) => PromiseLike<Page<Row>>,
): Promise<{ rows: Row[]; total: number }> {
  const rows: Row[] = [];
  let total = 0;

  while (rows.length < limit) {
    const isFirstPage = rows.length === 0;

    const { data, count, error } = await fetchPage({
      from: rows.length,
      to: limit - 1,
      withCount: isFirstPage,
    });

    if (error) throw error;

    if (isFirstPage) total = count ?? data?.length ?? 0;
    if (!data || data.length === 0) break;

    rows.push(...data);

    if (rows.length >= total) break;
  }

  return { rows, total };
}

/**
 * `cache` compares arguments by identity and the filters hold arrays, so the
 * loaders are keyed on the filters' query string instead: two callers with
 * equal filters share one query per request.
 */
function filtersKey(filters: PracticeFilters): string {
  return buildPracticeFilterParams(filters).toString();
}

/**
 * Back from the key through the parser, so whatever a caller passes, only
 * validated values reach the query (a `dso` that is not a uuid would fail it).
 */
function filtersFromKey(key: string): PracticeFilters {
  const params = new URLSearchParams(key);

  return parsePracticeFilters({
    q: params.getAll('q'),
    state: params.getAll('state'),
    ownership: params.getAll('ownership'),
    dso: params.getAll('dso'),
    specialty: params.getAll('specialty'),
  });
}

const loadPointsByKey = cache(
  async (key: string): Promise<PracticePointsResult> => {
    const client = getSupabaseServerClient<Database>();
    const filters = filtersFromKey(key);

    const { rows, total } = await fetchUpTo(PRACTICE_POINT_LIMIT, (range) =>
      selectPracticeRows(client, filters, range),
    );

    return {
      points: rows.map(toPracticePoint),
      total,
      capped: total > rows.length,
    };
  },
);

/**
 * Every practice matching the filters, ordered by name, including those
 * without coordinates (the explorer lists them without a pin). Values inside
 * one facet are OR-ed; facets are AND-ed. Throws on a query error.
 */
export function loadPracticePoints(
  filters: PracticeFilters,
): Promise<PracticePointsResult> {
  return loadPointsByKey(filtersKey(filters));
}

/** Every DSO's id and name, ordered by name. */
const loadDsos = cache(async () => {
  const client = getSupabaseServerClient<Database>();

  const { data, error } = await client
    .from('dsos')
    .select('id, name')
    .order('name');

  if (error) throw error;

  return data;
});

function selectFacetRows(
  client: Client,
  q: string,
  range: { from: number; to: number; withCount: boolean },
) {
  let query = client
    .from('practices')
    .select('ownership_type, state, dso_id, specialties', {
      count: range.withCount ? 'exact' : undefined,
    });

  const search = searchFilter(q);

  if (search) query = query.or(search);

  return query.order('id').range(range.from, range.to);
}

/**
 * The facet columns of every practice matching the search text, whatever
 * else is selected: every facet count comes from this one read, and the
 * common case (toggling a checkbox, same search) reuses it within a request.
 */
const loadFacetRows = cache(async (q: string): Promise<PracticeFacetRow[]> => {
  const client = getSupabaseServerClient<Database>();

  const { rows } = await fetchUpTo(FACET_SCAN_LIMIT, (range) =>
    selectFacetRows(client, q, range),
  );

  return rows.map((row) => ({
    ownershipType: row.ownership_type,
    state: row.state,
    dsoId: row.dso_id,
    specialties: row.specialties,
  }));
});

const loadFacetsByKey = cache(async (key: string): Promise<PracticeFacets> => {
  const filters = filtersFromKey(key);

  const [rows, dsos] = await Promise.all([
    loadFacetRows(sanitizeSearch(filters.q)),
    loadDsos(),
  ]);

  return countPracticeFacets(
    rows,
    filters,
    new Map(dsos.map((dso) => [dso.id, dso.name])),
  );
});

/**
 * Counts for the filter rail: for each facet, how many practices each option
 * would give with the search text and every other facet's selection applied.
 * Options nobody has are left out, except the ones currently selected.
 * Throws on a query error.
 */
export function loadPracticeFacets(
  filters: PracticeFilters,
): Promise<PracticeFacets> {
  return loadFacetsByKey(filtersKey(filters));
}
