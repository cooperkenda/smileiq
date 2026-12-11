'use client';

import * as React from 'react';

import { Popover as PopoverPrimitive } from 'radix-ui';

import { cn } from '../lib/utils';

const Popover = PopoverPrimitive.Root;

const PopoverTrigger = PopoverPrimitive.Trigger;

const PopoverAnchor = PopoverPrimitive.Anchor;

const PopoverContent: React.FC<
  React.ComponentProps<typeof PopoverPrimitive.Content> & {
    /** Caret pointing at the trigger (DropdownMenuContent's same tail). */
    arrow?: boolean;
  }
> = ({
  className,
  align = 'center',
  sideOffset = 4,
  arrow = false,
  children,
  ...props
}) => (
  <PopoverPrimitive.Portal>
    <PopoverPrimitive.Content
      align={align}
      sideOffset={sideOffset}
      className={cn(
        'bg-popover text-popover-foreground data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=open]:fade-in-0 data-[state=closed]:zoom-out-95 data-[state=open]:zoom-in-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 w-72 rounded-md border p-4 shadow-md outline-hidden',
        className,
      )}
      {...props}
    >
      {children}
      {arrow ? (
        // A bordered caret that merges with the panel (DropdownMenuContent's
        // tail): a square rotated 45°, centred on the panel's edge. Radix
        // positions and flips the 12×6 slot per side.
        <PopoverPrimitive.Arrow asChild width={12} height={6}>
          <span className="relative block h-1.5 w-3">
            <span className="bg-popover absolute top-0 left-1/2 block size-3 -translate-x-1/2 -translate-y-1/2 rotate-45 border-r border-b" />
          </span>
        </PopoverPrimitive.Arrow>
      ) : null}
    </PopoverPrimitive.Content>
  </PopoverPrimitive.Portal>
);

PopoverContent.displayName = PopoverPrimitive.Content.displayName;

export { Popover, PopoverTrigger, PopoverContent, PopoverAnchor };
