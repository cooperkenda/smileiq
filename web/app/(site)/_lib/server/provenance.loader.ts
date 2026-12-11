import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import type { ProvenanceByField } from '../provenance';

/**
 * Field-level provenance for one record (`entityType` is the table name,
 * e.g. `practices`), keyed by field name for the profile's lookups.
 */
export const loadProvenance = cache(
  async (entityType: string, entityId: string): Promise<ProvenanceByField> => {
    const client = getSupabaseServerClient<Database>();

    const { data, error } = await client
      .from('field_provenance')
      .select(
        'field_name, confidence, verified_at, source_url, source:sources(name, url, reliability)',
      )
      .eq('entity_type', entityType)
      .eq('entity_id', entityId);

    if (error) throw error;

    const byField: ProvenanceByField = new Map();

    for (const row of data ?? []) {
      byField.set(row.field_name, row);
    }

    return byField;
  },
);
