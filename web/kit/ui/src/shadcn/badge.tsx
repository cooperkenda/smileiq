import * as React from 'react';

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '../lib/utils';

/**
 * Badges are a gray pill with the word in foreground text (decided
 * 2026-10-04): no tinted fill, no tinted border, no coloured text. A state
 * that matters adds ONE small dot before the word (`dot`, or the semantic
 * variants below); a purely categorical label has no dot. On the muted page
 * (not on a card, row or popover) use `outline`, the white pill with the
 * default border, so the badge does not vanish into the page.
 */
const badgeVariants = cva(
  'focus:ring-ring inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors focus:ring-2 focus:ring-offset-2 focus:outline-hidden',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground border-transparent',
        secondary: 'bg-secondary text-secondary-foreground border-transparent',
        neutral: 'bg-muted text-foreground border-transparent',
        outline: 'bg-card text-foreground',
        // Semantic states: the neutral pill plus a dot in the state colour
        // (`BADGE_VARIANT_DOT`). Info carries no colour, so it has no dot.
        destructive: 'bg-muted text-foreground border-transparent',
        success: 'bg-muted text-foreground border-transparent',
        warning: 'bg-muted text-foreground border-transparent',
        info: 'bg-muted text-foreground border-transparent',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>;

const BADGE_VARIANT_DOT: Partial<Record<BadgeVariant, string>> = {
  destructive: 'bg-destructive',
  success: 'bg-primary',
  warning: 'bg-warning',
};

/** The one state accent a badge may carry: a 6px dot before the word. */
function BadgeDot({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn('size-1.5 shrink-0 rounded-full', className)}
    />
  );
}

export interface BadgeProps
  extends
    React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {
  /**
   * The dot's colour class (`bg-brand-accent`), or `false` for none. Left
   * out, the semantic variants draw their own dot.
   */
  dot?: string | false;
}

function Badge({ className, variant, dot, children, ...props }: BadgeProps) {
  const dotClassName =
    dot === false ? null : (dot ?? BADGE_VARIANT_DOT[variant ?? 'default']);

  return (
    <div className={cn(badgeVariants({ variant }), className)} {...props}>
      {dotClassName ? <BadgeDot className={dotClassName} /> : null}
      {children}
    </div>
  );
}

export { Badge, BadgeDot, badgeVariants };
