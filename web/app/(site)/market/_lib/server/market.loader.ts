import 'server-only';

import { cache } from 'react';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import type { Database } from '~/lib/database.types';

import { MARKETS } from '../markets';
import type { TrackedPractice } from '../types';

/** Cap on our own practices drawn on a market map. */
const TRACKED_LIMIT = 1000;

/**
 * Practices from our database with coordinates inside a market's bounding
 * box, drawn over the market-wide clinic layer. Keyed by slug so React
 * `cache()` can dedupe it within a request.
 */
export const loadTrackedPractices = cache(
  async (slug: string): Promise<TrackedPractice[]> => {
    const market = MARKETS.find((entry) => entry.slug === slug);

    if (!market) return [];

    const [minLng, minLat, maxLng, maxLat] = market.bbox;
    const client = getSupabaseServerClient<Database>();

    const { data, error } = await client
      .from('practices')
      .select('id, slug, name, city, latitude, longitude')
      .gte('latitude', minLat)
      .lte('latitude', maxLat)
      .gte('longitude', minLng)
      .lte('longitude', maxLng)
      .limit(TRACKED_LIMIT);

    if (error) throw error;

    return (data ?? []).flatMap((practice) =>
      practice.latitude == null || practice.longitude == null
        ? []
        : [
            {
              id: practice.id,
              slug: practice.slug,
              name: practice.name,
              city: practice.city,
              latitude: practice.latitude,
              longitude: practice.longitude,
            },
          ],
    );
  },
);
