'use client';

import * as React from 'react';

import { Tabs as TabsPrimitive } from 'radix-ui';

import { cn } from '../lib/utils';

/**
 * Two tab shapes, matching how HubSpot uses them:
 *
 * - `underline` (default) is page navigation — the tab bar that sits under a
 *   record or list header and swaps the view beneath it.
 * - `pill` is a segmented control — a binary or short mode switch inside a
 *   form, where the options are settings rather than destinations.
 *
 * The variant is set once on `TabsList` and reaches the triggers through
 * context, so a tab bar can never end up half-styled.
 */
type TabsVariant = 'underline' | 'pill';

const TabsVariantContext = React.createContext<TabsVariant>('underline');

const Tabs = TabsPrimitive.Root;

const listVariants: Record<TabsVariant, string> = {
  // The rule under the tabs is the darker `--input` gray, so it reads
  // across the page (Cooper, 2026-11-22; `--border` before).
  underline:
    'border-input inline-flex h-auto w-max min-w-full items-center justify-start gap-6 rounded-none border-b bg-transparent p-0',
  // rounded-lg around the rounded-md triggers: the inner corner is the outer
  // one less the p-1 inset, so the two curves nest instead of colliding.
  pill: 'bg-muted text-muted-foreground inline-flex h-10 items-center justify-center rounded-lg p-1',
};

const triggerVariants: Record<TabsVariant, string> = {
  // -mb-px pulls the active underline onto the list's own bottom border so
  // the two read as a single rule rather than a doubled line. The active
  // line is 3px (decided 2026-10-07, 2px before).
  underline:
    'text-muted-foreground hover:text-foreground data-[state=active]:border-primary data-[state=active]:text-foreground -mb-px border-b-[3px] border-transparent px-3 py-2.5 text-base',
  pill: 'data-[state=active]:bg-background data-[state=active]:text-foreground rounded-md px-3 py-1.5 text-sm',
};

// The focus ring is for keyboard users only. Radix moves focus to a tab by
// script when it is clicked, which Chrome reports as :focus-visible, so a
// mouse or touch press marks the trigger (`data-pointer-focus`, set in
// TabsTrigger) and the ring stays off until a key is pressed (2026-10-12).
const TAB_TRIGGER_BASE =
  'ring-offset-background focus-visible:ring-ring inline-flex cursor-pointer items-center justify-center bg-transparent font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden data-[pointer-focus]:focus-visible:ring-0 data-[pointer-focus]:focus-visible:ring-offset-0 disabled:pointer-events-none disabled:opacity-50';

/**
 * Tab-trigger styling for elements that sit in a tab bar without being Radix
 * triggers — an overflow "More" menu button, for instance. Prefer
 * `TabsTrigger`; this exists so those exceptions cannot drift.
 */
function tabTriggerClassName(
  variant: TabsVariant = 'underline',
  className?: string,
) {
  return cn(TAB_TRIGGER_BASE, triggerVariants[variant], className);
}

const TabsList: React.FC<
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.List> & {
    variant?: TabsVariant;
  }
> = ({ className, variant = 'underline', children, ...props }) => (
  <TabsPrimitive.List
    className={cn(listVariants[variant], className)}
    {...props}
  >
    <TabsVariantContext.Provider value={variant}>
      {children}
    </TabsVariantContext.Provider>
  </TabsPrimitive.List>
);
TabsList.displayName = TabsPrimitive.List.displayName;

/** Keys that move between tabs or pick one: they bring the focus ring back. */
const TAB_NAVIGATION_KEYS = new Set([
  'Tab',
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'Enter',
  ' ',
]);

const TabsTrigger: React.FC<
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Trigger> & {
    variant?: TabsVariant;
  }
> = ({ className, variant, onPointerDown, onKeyDown, onBlur, ...props }) => {
  const listVariant = React.useContext(TabsVariantContext);

  return (
    <TabsPrimitive.Trigger
      className={tabTriggerClassName(variant ?? listVariant, className)}
      {...props}
      // Pointer focus hides the ring; a key that moves or picks a tab
      // brings it back (see TAB_TRIGGER_BASE). Modifiers and shortcuts
      // (⌘⇧4 for a screenshot) leave it hidden (2026-10-18).
      onPointerDown={(event) => {
        event.currentTarget.dataset.pointerFocus = '';
        onPointerDown?.(event);
      }}
      onKeyDown={(event) => {
        if (
          !event.metaKey &&
          !event.ctrlKey &&
          !event.altKey &&
          TAB_NAVIGATION_KEYS.has(event.key)
        ) {
          delete event.currentTarget.dataset.pointerFocus;
        }
        onKeyDown?.(event);
      }}
      onBlur={(event) => {
        delete event.currentTarget.dataset.pointerFocus;
        onBlur?.(event);
      }}
    />
  );
};
TabsTrigger.displayName = TabsPrimitive.Trigger.displayName;

const TabsContent: React.FC<
  React.ComponentPropsWithoutRef<typeof TabsPrimitive.Content>
> = ({ className, ...props }) => (
  <TabsPrimitive.Content
    className={cn(
      'ring-offset-background focus-visible:ring-ring mt-2 focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-hidden',
      className,
    )}
    {...props}
  />
);
TabsContent.displayName = TabsPrimitive.Content.displayName;

export { Tabs, TabsList, TabsTrigger, TabsContent, tabTriggerClassName };
export type { TabsVariant };
