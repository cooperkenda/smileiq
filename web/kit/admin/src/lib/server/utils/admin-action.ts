import { notFound } from 'next/navigation';

import { getSupabaseServerClient } from '@kit/supabase/server-client';

import { isSuperAdmin } from './is-super-admin';

/**
 * @name adminAction
 * @description Wrap a server action to ensure the user is an active super
 * admin (the database's `is_active_super_admin`); anyone else gets the 404.
 * @param fn
 */
export function adminAction<Args, Response>(fn: (params: Args) => Response) {
  return async (params: Args): Promise<Awaited<Response>> => {
    const isAdmin = await isSuperAdmin(getSupabaseServerClient());

    if (!isAdmin) {
      notFound();
    }

    return await fn(params);
  };
}
