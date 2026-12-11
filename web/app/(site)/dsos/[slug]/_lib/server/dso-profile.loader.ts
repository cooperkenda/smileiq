import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

type DsoRow = Database['public']['Tables']['dsos']['Row'];

export type DsoReference = Pick<DsoRow, 'id' | 'name' | 'slug'>;

export type DsoMember = Pick<
  Database['public']['Tables']['practices']['Row'],
  | 'id'
  | 'slug'
  | 'name'
  | 'city'
  | 'state'
  | 'ownership_type'
  | 'last_verified_at'
>;

export interface DsoProfile {
  dso: DsoRow & { parent: DsoReference | null };
  /** Sub-brands: the DSOs whose parent is this one, by name. */
  children: DsoReference[];
  /** Member practices by name. */
  members: DsoMember[];
  memberCount: number;
  /** Member practices per province, largest first. A null state is "unknown". */
  spread: { state: string | null; count: number }[];
}

/**
 * One DSO by slug with its parent, sub-brands and member practices, or null
 * for an unknown slug. The slug resolves the row first (everything else
 * hangs off its id), then the rest is one wave. The parent is a separate
 * lookup by id on purpose: PostgREST's self-referential embed on `dsos` was
 * unreliable.
 */
export const loadDsoProfile = cache(
  async (slug: string): Promise<DsoProfile | null> => {
    const client = getSupabaseServerClient<Database>();

    const { data: row, error } = await client
      .from('dsos')
      .select('*')
      .eq('slug', slug)
      .maybeSingle();

    if (error) throw error;
    if (!row) return null;

    const [parent, children, members] = await Promise.all([
      row.parent_dso_id
        ? client
            .from('dsos')
            .select('id, name, slug')
            .eq('id', row.parent_dso_id)
            .maybeSingle()
        : null,
      client
        .from('dsos')
        .select('id, name, slug')
        .eq('parent_dso_id', row.id)
        .order('name'),
      client
        .from('practices')
        .select('id, slug, name, city, state, ownership_type, last_verified_at')
        .eq('dso_id', row.id)
        .order('name'),
    ]);

    if (parent?.error) throw parent.error;
    if (children.error) throw children.error;
    if (members.error) throw members.error;

    const memberRows = members.data ?? [];

    // Geographic spread by province, tallied here (small row counts).
    const spread = new Map<string | null, number>();

    for (const member of memberRows) {
      const state = member.state || null;

      spread.set(state, (spread.get(state) ?? 0) + 1);
    }

    return {
      dso: { ...row, parent: parent?.data ?? null },
      children: children.data ?? [],
      members: memberRows,
      memberCount: memberRows.length,
      spread: [...spread.entries()]
        .map(([state, count]) => ({ state, count }))
        .sort((a, b) => b.count - a.count),
    };
  },
);
