'use client';

import * as React from 'react';

import { Tooltip as TooltipPrimitive } from 'radix-ui';

import { cn } from '../lib/utils';

const TooltipProvider = TooltipPrimitive.Provider;

const Tooltip = TooltipPrimitive.Root;

const TooltipTrigger = TooltipPrimitive.Trigger;

const TooltipContent: React.FC<
  React.ComponentPropsWithRef<typeof TooltipPrimitive.Content> & {
    /**
     * Draw the pointer tail aimed at the trigger. On by default: every hover
     * label in the app is this one shape, so a tooltip always points at what
     * it describes. Pass `arrow={false}` only where the tail would collide
     * with the trigger's own chrome.
     */
    arrow?: boolean;
  }
> = ({ className, sideOffset = 6, arrow = true, children, ...props }) => (
  // Portalled to the body. Un-portalled, Radix mounts the content as a DOM
  // SIBLING of the trigger — and Tailwind's `space-x-*` compiles to
  // `> :not(:last-child)`, so a tooltip opening inside a spaced row (the
  // overlapping assignee avatars) re-computes its siblings' margins and the
  // row visibly jumps. A tooltip must never be able to move the layout it
  // describes.
  <TooltipPrimitive.Portal>
    <TooltipPrimitive.Content
      sideOffset={sideOffset}
      className={cn(
        'bg-foreground text-background animate-in fade-in-0 zoom-in-95 data-[state=closed]:animate-out data-[state=closed]:fade-out-0 data-[state=closed]:zoom-out-95 data-[side=bottom]:slide-in-from-top-2 data-[side=left]:slide-in-from-right-2 data-[side=right]:slide-in-from-left-2 data-[side=top]:slide-in-from-bottom-2 z-50 overflow-hidden rounded-md px-3 py-1.5 text-xs',
        // The tail is painted outside the bubble, so it needs the clip off.
        arrow && 'overflow-visible',
        className,
      )}
      {...props}
    >
      {children}
      {arrow ? (
        <TooltipPrimitive.Arrow
          width={12}
          height={6}
          className="fill-foreground"
        />
      ) : null}
    </TooltipPrimitive.Content>
  </TooltipPrimitive.Portal>
);
TooltipContent.displayName = TooltipPrimitive.Content.displayName;

export { Tooltip, TooltipTrigger, TooltipContent, TooltipProvider };
