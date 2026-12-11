import Link from 'next/link';

import { ArrowLeft02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

/** The "back to the list" link above a profile's title. */
export function BackLink({
  href,
  children,
}: React.PropsWithChildren<{ href: string }>) {
  return (
    <Link
      href={href}
      className={
        'text-muted-foreground hover:text-foreground inline-flex w-fit cursor-pointer items-center gap-2 text-sm font-medium transition-colors'
      }
    >
      <HugeiconsIcon
        icon={ArrowLeft02Icon}
        size={16}
        strokeWidth={2}
        aria-hidden
      />
      {children}
    </Link>
  );
}
