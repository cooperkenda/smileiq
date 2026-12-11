import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

export interface DsoListRow {
  id: string;
  name: string;
  slug: string | null;
  headquarters_city: string | null;
  headquarters_state: string | null;
  ownership_model: string | null;
  /** Practices whose `dso_id` is this DSO. */
  memberCount: number;
}

/**
 * Every DSO by name with its member practice count: the DSOs and the member
 * links in one wave, tallied here (PostgREST cannot GROUP BY).
 */
export const loadDsos = cache(async (): Promise<DsoListRow[]> => {
  const client = getSupabaseServerClient<Database>();

  const [dsos, members] = await Promise.all([
    client
      .from('dsos')
      .select(
        'id, name, slug, headquarters_city, headquarters_state, ownership_model',
      )
      .order('name'),
    client.from('practices').select('dso_id').not('dso_id', 'is', null),
  ]);

  if (dsos.error) throw dsos.error;
  if (members.error) throw members.error;

  const counts = new Map<string, number>();

  for (const member of members.data ?? []) {
    if (member.dso_id) {
      counts.set(member.dso_id, (counts.get(member.dso_id) ?? 0) + 1);
    }
  }

  return (dsos.data ?? []).map((dso) => ({
    ...dso,
    memberCount: counts.get(dso.id) ?? 0,
  }));
});
