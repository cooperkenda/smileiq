import Link from 'next/link';

import { ArrowRight02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { cn } from '@kit/ui/utils';

/**
 * One overview count: a muted glyph and label over the number. With `href`
 * the whole card is a link into the list it counts.
 */
export function StatCard({
  icon,
  label,
  value,
  href,
}: {
  icon: IconSvgElement;
  label: React.ReactNode;
  value: string;
  href?: string;
}) {
  const card = (
    <Card
      className={cn(
        'h-full',
        href && 'group-hover:border-foreground/30 transition-colors',
      )}
    >
      <CardHeader className={'pb-2'}>
        <p className={'text-muted-foreground flex items-center gap-2 text-sm'}>
          <HugeiconsIcon
            icon={icon}
            size={16}
            strokeWidth={1.5}
            className={'shrink-0'}
            aria-hidden
          />
          {label}
        </p>
      </CardHeader>

      <CardContent className={'flex items-center justify-between gap-4'}>
        <span className={'text-3xl font-bold tracking-tight tabular-nums'}>
          {value}
        </span>

        {href ? (
          <HugeiconsIcon
            icon={ArrowRight02Icon}
            size={16}
            strokeWidth={2}
            className={
              'text-muted-foreground group-hover:text-foreground shrink-0 transition-colors'
            }
            aria-hidden
          />
        ) : null}
      </CardContent>
    </Card>
  );

  if (!href) return card;

  return (
    <Link
      href={href}
      className={
        'group focus-visible:ring-ring cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:outline-hidden'
      }
      data-test={'stat-card-link'}
    >
      {card}
    </Link>
  );
}
