import * as React from 'react';

import { ArrowDown01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { cn } from '@kit/ui/utils';

/**
 * Create forms, on the industry pattern (HubSpot's create panels): a label
 * above every field and a framed control with a gray prompt, so an empty
 * field reads as "fill me in" on touch screens too (no hover needed).
 */

/** A framed picker trigger, the kit `Input`'s box (h-9, `border-input`,
 * `rounded-md`), so pickers, dates and text inputs line up. */
export const FORM_CONTROL_CLASS =
  'border-input hover:border-ring/50 focus-visible:ring-ring data-[state=open]:ring-ring flex h-9 w-full min-w-0 cursor-pointer items-center gap-2 rounded-md border bg-transparent px-3 text-left text-sm transition-colors focus-visible:ring-1 focus-visible:outline-hidden data-[state=open]:ring-1 disabled:cursor-not-allowed disabled:opacity-50';

/** A label above its control; `required` adds the red `*`, `hint` a muted
 * line under the control, `adornment` a badge after the label. */
export function FormField({
  label,
  htmlFor,
  required = false,
  hint,
  adornment,
  className,
  children,
}: {
  label: string;
  htmlFor?: string;
  required?: boolean;
  hint?: React.ReactNode;
  adornment?: React.ReactNode;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn('flex min-w-0 flex-col gap-1.5', className)}>
      {adornment ? (
        // The adornment (a badge) sits beside the label, never inside it.
        <div className="flex min-w-0 items-center gap-2">
          <label htmlFor={htmlFor} className="text-sm font-medium">
            {label}
            {required ? (
              <span className="text-destructive ml-0.5">*</span>
            ) : null}
          </label>
          {adornment}
        </div>
      ) : (
        <label htmlFor={htmlFor} className="text-sm font-medium">
          {label}
          {required ? <span className="text-destructive ml-0.5">*</span> : null}
        </label>
      )}
      {children}
      {hint ? <p className="text-muted-foreground text-xs">{hint}</p> : null}
    </div>
  );
}

/** The gray prompt an empty picker shows ("Select people"). */
export function FormPlaceholder({ children }: { children: React.ReactNode }) {
  return (
    <span className="text-muted-foreground truncate font-normal">
      {children}
    </span>
  );
}

/** A picker trigger's body: the value (or prompt) then the chevron at the
 * trailing edge. */
export function FormControlBody({ children }: { children: React.ReactNode }) {
  return (
    <>
      <span className="flex min-w-0 flex-1 items-center">{children}</span>
      <HugeiconsIcon
        icon={ArrowDown01Icon}
        size={16}
        strokeWidth={2}
        className="text-muted-foreground shrink-0"
      />
    </>
  );
}
