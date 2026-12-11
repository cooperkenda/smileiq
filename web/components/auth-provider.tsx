'use client';

import { useAuthChangeListener } from '@kit/supabase/hooks/use-auth-change-listener';

import pathsConfig from '~/config/paths.config';

/** The routes a signed-out browser is sent away from. */
const PRIVATE_PATH_PREFIXES = [pathsConfig.app.admin];

/**
 * Watches the browser's Supabase session: signing out on a private page
 * (the super admin area) leaves it with a full page load, so no signed-in
 * state survives in the browser.
 */
export function AuthProvider(props: React.PropsWithChildren) {
  useAuthChangeListener({
    privatePathPrefixes: PRIVATE_PATH_PREFIXES,
  });

  return props.children;
}
