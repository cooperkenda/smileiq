import { useMutation } from '@tanstack/react-query';

import { useSupabase } from './use-supabase';

export function useSignOut() {
  const client = useSupabase();

  return useMutation({
    // This browser only (Cooper, 2026-11-24): signing out on the web never
    // signs the phone app out, and the reverse. supabase-js defaults to
    // `global`, which ends every session the user has.
    mutationFn: () => {
      return client.auth.signOut({ scope: 'local' });
    },
  });
}
