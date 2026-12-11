'use client';

import { useEffect, useRef, useState } from 'react';

import { Popover as PopoverPrimitive } from 'radix-ui';

import { Popover, PopoverContent, PopoverTrigger } from '@kit/ui/popover';
import { cn } from '@kit/ui/utils';

/** Hover delays, the site's tooltip delay (`TooltipProvider`, 150ms). */
const OPEN_DELAY_MS = 150;
const CLOSE_DELAY_MS = 150;

/**
 * A tooltip that also works on a touch screen: a small dark bubble with a
 * tail (the kit tooltip's look) that opens on mouse hover, on keyboard
 * focus, and on a tap or click. A Radix tooltip never opens on touch, so
 * what it holds is out of reach on a phone; this is a Popover underneath.
 *
 * - Mouse: hovering opens it after the tooltip delay, leaving closes it; a
 *   click pins it open (so a link inside can be reached) and a second click
 *   closes it.
 * - Touch: a tap toggles it; a tap elsewhere closes it.
 * - Keyboard: focusing the trigger opens it, Enter or Space toggles it,
 *   Escape or moving focus away closes it.
 *
 * `trigger` is one focusable element (it receives the trigger props through
 * `asChild`); a non-button trigger gets `role="button"`.
 */
export function HoverPopover({
  trigger,
  children,
  className,
}: React.PropsWithChildren<{
  trigger: React.ReactElement;
  className?: string;
}>) {
  const [open, setOpen] = useState(false);
  const pinned = useRef(false);
  const pointerType = useRef<string>('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  const clearTimer = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
  };

  const show = (next: boolean, delay = 0) => {
    clearTimer();

    if (!next) pinned.current = false;

    if (delay === 0) {
      setOpen(next);
      return;
    }

    timer.current = setTimeout(() => setOpen(next), delay);
  };

  const onHoverStart = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse') return;

    clearTimer();

    if (!open) timer.current = setTimeout(() => setOpen(true), OPEN_DELAY_MS);
  };

  const onHoverEnd = (event: React.PointerEvent) => {
    if (event.pointerType !== 'mouse' || pinned.current) return;

    show(false, CLOSE_DELAY_MS);
  };

  const toggle = () => {
    if (open) {
      show(false);
    } else {
      pinned.current = true;
      show(true);
    }
  };

  return (
    <Popover
      open={open}
      onOpenChange={(next) => {
        // Radix asks to close on Escape, an outside press, or focus
        // leaving; opening is ours alone.
        if (!next) show(false);
      }}
    >
      <PopoverTrigger
        asChild
        role={'button'}
        onPointerDown={(event) => {
          pointerType.current = event.pointerType;
        }}
        onPointerEnter={onHoverStart}
        onPointerLeave={onHoverEnd}
        onFocus={(event) => {
          // Keyboard focus only: a click or tap focuses too, and handles
          // itself below.
          if (event.currentTarget.matches(':focus-visible')) show(true);
        }}
        onClick={(event) => {
          // Ours instead of Radix's toggle: a mouse click on a hover-opened
          // bubble pins it rather than closing it.
          event.preventDefault();

          const wasMouse = pointerType.current === 'mouse';
          pointerType.current = '';

          if (wasMouse && open && !pinned.current) {
            clearTimer();
            pinned.current = true;
            return;
          }

          toggle();
        }}
        onKeyDown={(event) => {
          // A native button turns these into a click already.
          if (event.currentTarget instanceof HTMLButtonElement) return;

          if (event.key === 'Enter' || event.key === ' ') {
            event.preventDefault();
            toggle();
          }
        }}
      >
        {trigger}
      </PopoverTrigger>

      <PopoverContent
        side={'top'}
        sideOffset={6}
        // Opened by hover or focus, the bubble must not take the focus.
        onOpenAutoFocus={(event) => event.preventDefault()}
        onCloseAutoFocus={(event) => event.preventDefault()}
        onPointerEnter={(event) => {
          if (event.pointerType === 'mouse') clearTimer();
        }}
        onPointerLeave={onHoverEnd}
        className={cn(
          // The kit tooltip's bubble (`TooltipContent`).
          'bg-foreground text-background w-auto rounded-md border-0 px-3 py-1.5 text-xs shadow-none',
          className,
        )}
      >
        {children}

        <PopoverPrimitive.Arrow
          width={12}
          height={6}
          className={'fill-foreground'}
        />
      </PopoverContent>
    </Popover>
  );
}
