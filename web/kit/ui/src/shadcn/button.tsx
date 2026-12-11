import * as React from 'react';

import { cva } from 'class-variance-authority';
import type { VariantProps } from 'class-variance-authority';
import { Slot } from 'radix-ui';

import { cn } from '../lib/utils';

/**
 * Buttons follow the HubSpot control language: flat fills (no drop shadow),
 * a tight 6px corner on solid/outline actions, and a visible hairline on outline
 * controls (the `--input` token, shared with form fields so a button and an
 * input sitting side by side in a toolbar read as the same family).
 *
 * Shape is a separate axis from size because HubSpot mixes both in one bar:
 * solid page actions stay rectangular, while filter/sort controls and
 * standalone icon buttons are fully rounded. Pair `shape="pill"` with
 * `size="icon"` for the circular icon buttons.
 */
const buttonVariants = cva(
  'focus-visible:ring-ring inline-flex cursor-pointer items-center justify-center rounded-md text-sm whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:outline-hidden disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default:
          'bg-primary text-primary-foreground hover:bg-primary/90 font-semibold',
        destructive:
          'bg-destructive text-destructive-foreground hover:bg-destructive/90 font-semibold',
        outline:
          'border-input bg-background hover:bg-accent hover:text-accent-foreground border font-semibold',
        secondary:
          'bg-secondary text-secondary-foreground hover:bg-secondary/80 font-semibold',
        // Low-emphasis actions stay at medium weight, the way HubSpot's
        // unframed text actions ("Advanced filters") read lighter than the
        // framed controls beside them.
        ghost: 'hover:bg-accent hover:text-accent-foreground font-medium',
        link: 'decoration-primary font-medium underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2',
        sm: 'h-8 px-3 text-xs',
        lg: 'h-10 px-8',
        icon: 'h-9 w-9',
      },
      // Declared after `size` so the pill radius wins the cva merge.
      shape: {
        rect: '',
        pill: 'rounded-full',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
      shape: 'rect',
    },
  },
);

export interface ButtonProps
  extends
    React.ComponentPropsWithRef<'button'>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

const Button: React.FC<ButtonProps> = ({
  className,
  variant,
  size,
  shape,
  asChild = false,
  ...props
}) => {
  const Comp = asChild ? Slot.Root : 'button';

  return (
    <Comp
      className={cn(buttonVariants({ variant, size, shape, className }))}
      {...props}
    />
  );
};

Button.displayName = 'Button';

export { Button, buttonVariants };
