import * as React from 'react';

import { type VariantProps, cva } from 'class-variance-authority';

import { cn } from '../lib/utils';

/**
 * Status boxes are neutral (decided 2026-10-04): the card surface, the
 * default border and foreground text whatever the state. The state is
 * carried by the title's weight (and a bold leading word where the copy has
 * one) plus ONE small accent, the leading icon in the state colour. No
 * tinted fill, no tinted border, no coloured text; info carries no colour.
 */
const alertVariants = cva(
  '[&>svg]:text-foreground bg-card text-foreground relative flex w-full flex-col gap-y-2 rounded-lg border px-4 py-3.5 text-sm [&>svg]:absolute [&>svg]:top-4 [&>svg]:left-4 [&>svg+div]:translate-y-[-3px] [&>svg~*]:pl-7',
  {
    variants: {
      variant: {
        default: '',
        destructive: '[&>svg]:text-destructive',
        success: '[&>svg]:text-primary',
        warning: '[&>svg]:text-warning',
        info: '[&>svg]:text-muted-foreground',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

const Alert: React.FC<
  React.ComponentPropsWithRef<'div'> & VariantProps<typeof alertVariants>
> = ({ className, variant, ...props }) => (
  <div
    role="alert"
    className={cn(alertVariants({ variant }), className)}
    {...props}
  />
);
Alert.displayName = 'Alert';

const AlertTitle: React.FC<React.ComponentPropsWithRef<'h5'>> = ({
  className,
  ...props
}) => (
  <h5
    className={cn('leading-none font-semibold tracking-tight', className)}
    {...props}
  />
);
AlertTitle.displayName = 'AlertTitle';

const AlertDescription: React.FC<React.ComponentPropsWithRef<'div'>> = ({
  className,
  ...props
}) => (
  <div
    className={cn('text-sm font-normal [&_p]:leading-relaxed', className)}
    {...props}
  />
);
AlertDescription.displayName = 'AlertDescription';

export { Alert, AlertTitle, AlertDescription };
