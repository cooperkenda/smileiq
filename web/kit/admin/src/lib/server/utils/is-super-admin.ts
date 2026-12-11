import { SupabaseClient } from '@supabase/supabase-js';

import { Database } from '@kit/supabase/database';

/**
 * @name isSuperAdmin
 * @description Check if the current user is a super admin: the role in
 * their token AND still on their auth user (`is_active_super_admin`), so a
 * removed super admin loses access at once instead of when their token
 * refreshes, and a new one waits for a fresh sign in.
 * @param client
 */
export async function isSuperAdmin(client: SupabaseClient<Database>) {
  try {
    const { data, error } = await client.rpc('is_active_super_admin');

    if (error) {
      throw error;
    }

    return data;
  } catch {
    return false;
  }
}
