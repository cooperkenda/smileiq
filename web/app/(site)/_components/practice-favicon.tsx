import Image from 'next/image';

import { Globe02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { cn } from '@kit/ui/utils';

import { faviconUrl } from '~/lib/favicon';

/**
 * The small identifying favicon of a practice's domain (a bare domain or a
 * website URL), or the neutral globe placeholder when there is no usable
 * domain. `unoptimized` skips the image proxy: these are tiny and Google
 * already serves them resized.
 */
export function PracticeFavicon({
  domain,
  size = 20,
  className,
}: {
  domain: string | null | undefined;
  size?: number;
  className?: string;
}) {
  const src = faviconUrl(domain, Math.max(32, size * 2));

  if (!src) {
    return (
      <span
        aria-hidden
        className={cn(
          'bg-muted text-muted-foreground inline-flex shrink-0 items-center justify-center rounded-md border',
          className,
        )}
        style={{ width: size, height: size }}
      >
        <HugeiconsIcon
          icon={Globe02Icon}
          size={Math.round(size * 0.6)}
          strokeWidth={1.5}
        />
      </span>
    );
  }

  return (
    <Image
      src={src}
      alt={''}
      width={size}
      height={size}
      unoptimized
      className={cn('shrink-0 rounded-md', className)}
    />
  );
}
