'use client';

import { usePathname } from 'next/navigation';

/**
 * Routes that are app-like workspaces filling exactly the space under the
 * header, so the footer would add page scroll. Exact matches only: a child
 * route such as `/practices/[slug]` keeps the footer.
 */
const WORKSPACE_PATHS = ['/practices'];

export function SiteFooterSlot({ children }: React.PropsWithChildren) {
  const pathname = usePathname();

  if (WORKSPACE_PATHS.includes(pathname)) {
    return null;
  }

  return children;
}
