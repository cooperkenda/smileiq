import { createBrowserClient } from '@supabase/ssr';

import { Database } from '../database.types';
import { deviceClockFetch } from '../device-clock-expiry';
import { getSupabaseClientKeys } from '../get-supabase-client-keys';

/**
 * @name getSupabaseBrowserClient
 * @description Get a Supabase client for use in the Browser
 */
export function getSupabaseBrowserClient<GenericSchema = Database>() {
  const keys = getSupabaseClientKeys();

  return createBrowserClient<GenericSchema>(keys.url, keys.publicKey, {
    // A computer whose clock is set ahead never refreshes its login in a
    // loop (device-clock-expiry.ts).
    global: { fetch: deviceClockFetch((input, init) => fetch(input, init)) },
  });
}
