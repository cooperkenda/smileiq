import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

/**
 * One practice by slug with everything its profile shows: the DSO and
 * owner, providers, technologies, growth signals and review snapshots. Null
 * for an unknown slug. Request-cached: the page's metadata and its body
 * share one read.
 */
export const loadPracticeBySlug = cache(async (slug: string) => {
  const client = getSupabaseServerClient<Database>();

  const { data, error } = await client
    .from('practices')
    .select(
      `*,
       dso:dsos(id, name, slug, parent_dso_id),
       owner:owners(id, name, kind, dso:dsos(id, name, slug)),
       practice_providers(role, is_owner, start_date, end_date, provider:providers(*)),
       practice_technologies(is_current, confidence, last_detected_at, deployment, detected_via, evidence_url, technology:technologies(name, category, vendor)),
       growth_signals(*),
       review_snapshots(*)`,
    )
    .eq('slug', slug)
    .maybeSingle();

  if (error) throw error;

  return data;
});

/** A practice as its profile page reads it. */
export type PracticeProfile = NonNullable<
  Awaited<ReturnType<typeof loadPracticeBySlug>>
>;
