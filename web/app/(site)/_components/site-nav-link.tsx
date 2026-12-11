'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';

import { cn } from '@kit/ui/utils';

import { isNavigationItemActive } from '../_lib/site-navigation';

/**
 * One header navigation entry. Client only for the active state: the label
 * is rendered by the server header and passed in.
 */
export function SiteNavLink({
  path,
  end,
  children,
}: React.PropsWithChildren<{ path: string; end?: boolean }>) {
  const pathname = usePathname();
  const active = isNavigationItemActive(pathname, { path, end });

  return (
    <Link
      href={path}
      aria-current={active ? 'page' : undefined}
      data-test={'site-nav-link'}
      className={cn(
        'focus-visible:ring-ring inline-flex h-8 shrink-0 cursor-pointer items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:outline-hidden focus-visible:ring-inset',
        active
          ? 'bg-muted text-foreground'
          : 'text-muted-foreground hover:bg-muted hover:text-foreground',
      )}
    >
      {children}
    </Link>
  );
}
