import 'server-only';

import { cache } from 'react';

import { notFound } from 'next/navigation';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { type ResearchRun, readMode, readStatus } from '../research';

/** Postgres `insufficient_privilege`: `kit.require_super_admin` raises it
 * for anyone who is not an active super admin. */
const NOT_A_SUPER_ADMIN = '42501';

/** How many runs the page shows (and counts the summary row over). */
export const RESEARCH_RUNS_LIMIT = 100;

/**
 * The Research page's read: the most recent runs with their practice, for
 * an active super admin. research_runs is private; the database decides
 * who may read it (`admin_research_runs`, 31-research-admin.sql), and
 * anyone it refuses gets the 404, as from the page's `AdminGuard`.
 */
export const loadResearchRuns = cache(async (): Promise<ResearchRun[]> => {
  const { data, error } = await getSupabaseServerClient().rpc(
    'admin_research_runs',
    { p_limit: RESEARCH_RUNS_LIMIT },
  );
  if (error?.code === NOT_A_SUPER_ADMIN) notFound();
  if (error) throw error;
  return (data ?? []).map((row) => ({
    ...row,
    mode: readMode(row.mode),
    status: readStatus(row.status),
    updated_fields: row.updated_fields ?? [],
  }));
});
