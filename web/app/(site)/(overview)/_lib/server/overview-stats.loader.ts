import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

export interface OverviewStats {
  practices: number;
  dsos: number;
  providers: number;
  independents: number;
  dsoOwned: number;
  /** Practices per province, largest first. A null state is "unknown". */
  coverage: { state: string | null; count: number }[];
  /** Practices per current practice management system, largest first. */
  pms: { name: string; count: number }[];
}

/**
 * Everything the overview page shows, in one wave: three head counts, the
 * two small practice columns tallied here (PostgREST cannot GROUP BY;
 * convert to an RPC when rows approach its 1,000 row page), and the current
 * PMS rows.
 */
export const loadOverviewStats = cache(async (): Promise<OverviewStats> => {
  const client = getSupabaseServerClient<Database>();

  const [practices, dsos, providers, rows, technologies] = await Promise.all([
    client.from('practices').select('*', { count: 'exact', head: true }),
    client.from('dsos').select('*', { count: 'exact', head: true }),
    client.from('providers').select('*', { count: 'exact', head: true }),
    client.from('practices').select('state, ownership_type'),
    // Empty until technology detection has run.
    client
      .from('practice_technologies')
      .select('is_current, technology:technologies(name, category)'),
  ]);

  if (practices.error) throw practices.error;
  if (dsos.error) throw dsos.error;
  if (providers.error) throw providers.error;
  if (rows.error) throw rows.error;
  if (technologies.error) throw technologies.error;

  const coverage = new Map<string | null, number>();
  let independents = 0;
  let dsoOwned = 0;

  for (const row of rows.data ?? []) {
    const state = row.state || null;

    coverage.set(state, (coverage.get(state) ?? 0) + 1);

    if (row.ownership_type === 'independent') independents++;
    if (row.ownership_type === 'dso') dsoOwned++;
  }

  const pms = new Map<string, number>();

  for (const row of technologies.data ?? []) {
    const technology = row.technology;

    if (row.is_current && technology?.category === 'pms' && technology.name) {
      pms.set(technology.name, (pms.get(technology.name) ?? 0) + 1);
    }
  }

  return {
    practices: practices.count ?? 0,
    dsos: dsos.count ?? 0,
    providers: providers.count ?? 0,
    independents,
    dsoOwned,
    coverage: [...coverage.entries()]
      .map(([state, count]) => ({ state, count }))
      .sort((a, b) => b.count - a.count),
    pms: [...pms.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count),
  };
});
