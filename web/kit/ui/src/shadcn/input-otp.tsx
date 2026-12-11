'use client';

import * as React from 'react';

import { OTPInput, OTPInputContext } from 'input-otp';

import { cn } from '../lib/utils';
import { otpPasteText } from '../lib/utils/otp-paste';

const InputOTP: React.FC<React.ComponentPropsWithoutRef<typeof OTPInput>> = ({
  className,
  containerClassName,
  ...props
}) => (
  <OTPInput
    containerClassName={cn(
      'flex items-center gap-2 has-disabled:opacity-50',
      containerClassName,
    )}
    className={cn('disabled:cursor-not-allowed', className)}
    // A paste keeps only the code (`123 456`, the email's sentence), never
    // cut to six characters with the space in it (2026-12-07).
    pasteTransformer={(text) => otpPasteText(text, props.maxLength)}
    {...props}
  />
);
InputOTP.displayName = 'InputOTP';

const InputOTPGroup: React.FC<React.ComponentPropsWithoutRef<'div'>> = ({
  className,
  ...props
}) => <div className={cn('flex items-center gap-2', className)} {...props} />;

InputOTPGroup.displayName = 'InputOTPGroup';

const InputOTPSlot: React.FC<
  React.ComponentPropsWithRef<'div'> & { index: number }
> = ({ index, className, ...props }) => {
  const inputOTPContext = React.useContext(OTPInputContext);
  const slot = inputOTPContext.slots[index];

  if (!slot) {
    return null;
  }

  const { char, isActive, hasFakeCaret } = slot;

  return (
    <div
      // Separate boxes, a digit each (2026-11-22, like the code fields in
      // other apps): the typed digit large, a filled box a step darker, the
      // box being typed in framed brand green.
      className={cn(
        'border-input bg-background text-foreground relative flex h-12 w-10 items-center justify-center rounded-md border text-xl font-semibold tabular-nums transition-[border-color,box-shadow] sm:h-14 sm:w-12 sm:text-2xl',
        char && 'border-foreground/30',
        isActive && 'border-brand-primary ring-brand-primary z-10 ring-1',
        className,
      )}
      {...props}
    >
      {char}
      {hasFakeCaret && (
        <div className="pointer-events-none absolute inset-0 flex items-center justify-center">
          <div className="animate-caret-blink bg-foreground h-6 w-px duration-1000" />
        </div>
      )}
    </div>
  );
};
InputOTPSlot.displayName = 'InputOTPSlot';

const InputOTPSeparator: React.FC<React.ComponentPropsWithoutRef<'div'>> = ({
  ...props
}) => (
  <div role="separator" {...props}>
    <div className="bg-border h-0.5 w-3 rounded-full" />
  </div>
);
InputOTPSeparator.displayName = 'InputOTPSeparator';

export { InputOTP, InputOTPGroup, InputOTPSlot, InputOTPSeparator };
