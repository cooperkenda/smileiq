import 'server-only';

import { cache } from 'react';

import { cookies } from 'next/headers';

import { createServerClient } from '@supabase/ssr';

import { Database } from '../database.types';
import { getSupabaseClientKeys } from '../get-supabase-client-keys';

/**
 * One client per request: a page render fires several loaders and each used
 * to build its own client (cookie adapter, key parse). `cache` dedupes the
 * construction within a React request; outside a render (route handlers) it
 * falls through to plain construction, which is the old behavior.
 */
const createRequestClient = cache(() => {
  const keys = getSupabaseClientKeys();

  return createServerClient<Database>(keys.url, keys.publicKey, {
    cookies: {
      async getAll() {
        const cookieStore = await cookies();

        return cookieStore.getAll();
      },
      async setAll(cookiesToSet) {
        const cookieStore = await cookies();

        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // The `setAll` method was called from a Server Component.
          // This can be ignored if you have middleware refreshing
          // user sessions.
        }
      },
    },
  });
});

/**
 * @name getSupabaseServerClient
 * @description Creates a Supabase client for use in the Server.
 */
export function getSupabaseServerClient<GenericSchema = Database>() {
  // Double cast: the request-cached client is always Database-typed; the
  // generic escape hatch (used by a few callers) needs the unknown bridge.
  return createRequestClient() as unknown as ReturnType<
    typeof createServerClient<GenericSchema>
  >;
}
