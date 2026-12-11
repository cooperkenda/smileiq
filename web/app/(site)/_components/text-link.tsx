import Link from 'next/link';

import { LinkSquare02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { cn } from '@kit/ui/utils';

import { externalHref } from '../_lib/external-href';

/** An inline text link: the primary colour, underlined on hover. */
export const TEXT_LINK_CLASS =
  'text-primary inline-flex cursor-pointer items-center gap-2 font-medium underline-offset-4 hover:underline';

/** A text link to a page of this site. */
export function TextLink({
  className,
  ...props
}: React.ComponentProps<typeof Link>) {
  return <Link className={cn(TEXT_LINK_CLASS, className)} {...props} />;
}

/**
 * A text link that leaves the site, opened in a new tab. An address that is
 * not a web address (`externalHref`) is shown as plain text instead.
 */
export function ExternalLink({
  href,
  className,
  showIcon = false,
  children,
  ...props
}: Omit<React.ComponentProps<'a'>, 'href' | 'target' | 'rel'> & {
  href: string | null | undefined;
  /** Draw the "leaves the site" arrow after the label. */
  showIcon?: boolean;
}) {
  const safeHref = externalHref(href);

  if (!safeHref) {
    return <span className={className}>{children}</span>;
  }

  return (
    <a
      href={safeHref}
      target={'_blank'}
      rel={'noreferrer'}
      className={cn(TEXT_LINK_CLASS, className)}
      {...props}
    >
      {children}

      {showIcon ? (
        <HugeiconsIcon
          icon={LinkSquare02Icon}
          size={14}
          strokeWidth={2}
          className={'shrink-0'}
          aria-hidden
        />
      ) : null}
    </a>
  );
}
