import * as React from 'react';

import { Search01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { cn } from '@kit/ui/utils';

type EmptyIcon = React.ComponentProps<typeof HugeiconsIcon>['icon'];

/**
 * Empty body for every list / table. Two situations read very differently,
 * so they get different states:
 *
 * - `no-match`: there are records, but the search / filters leave nothing
 *   to show. Names the search so it is obvious what to change.
 * - `first-run`: nothing narrowed the list and there is still nothing:
 *   there are none of these yet. Icon in a muted circle, "Add your first
 *   X", one-line hint, and the real Add button (`action`).
 */
export function ListEmptyState(
  props:
    | {
        variant: 'no-match';
        /** Plural noun for "No X found". */
        plural: string;
        search?: string;
        /** A list with a search and no filters: the hint names the search
         * alone. */
        searchOnly?: boolean;
        /** A line under the hint naming other lists the search does find. */
        elsewhere?: React.ReactNode;
        /** The solid `See All <Plural>` that clears the search, for hosts
         * that do not clear through the table's event. */
        action?: React.ReactNode;
        className?: string;
      }
    | {
        variant: 'first-run';
        icon: EmptyIcon;
        /** Singular noun for "Add your first X" (or a full `title`). */
        singular?: string;
        title?: string;
        hint?: string;
        /** The real Add button; omitted when the viewer cannot create. */
        action?: React.ReactNode;
        className?: string;
      },
) {
  if (props.variant === 'no-match') {
    const search = props.search?.trim() ?? '';
    return (
      <div
        data-test="list-empty-no-match"
        className={cn(
          'flex flex-col items-center justify-center gap-3 px-6 py-12 text-center',
          props.className,
        )}
      >
        <div className="bg-muted flex size-12 items-center justify-center rounded-full">
          <HugeiconsIcon
            icon={Search01Icon}
            size={22}
            strokeWidth={1.5}
            className="text-muted-foreground"
          />
        </div>
        <div className="flex flex-col gap-1">
          <p className="text-foreground text-base font-semibold tracking-tight">
            No {props.plural} found
          </p>
          <p className="text-muted-foreground max-w-sm text-sm">
            {search && props.searchOnly
              ? `Nothing matches "${search}". Try a different search.`
              : search
                ? `Nothing matches "${search}". Try a different search or clear the filters.`
                : 'Nothing matches the current filters. Try clearing them.'}
          </p>
        </div>
        {props.elsewhere ?? null}
        {props.action ?? null}
      </div>
    );
  }

  return (
    // min-h: the title and its Add button sit centered in the page body,
    // not hugging the toolbar.
    <div
      data-test="list-empty-first-run"
      className={cn(
        'flex min-h-[50vh] flex-col items-center justify-center gap-4 px-6 py-14 text-center',
        props.className,
      )}
    >
      <div className="bg-muted flex size-14 items-center justify-center rounded-full">
        <HugeiconsIcon
          icon={props.icon}
          size={28}
          strokeWidth={1.5}
          className="text-muted-foreground"
        />
      </div>
      <div className="flex flex-col gap-1">
        <h2 className="text-foreground text-lg font-semibold tracking-tight">
          {props.title ?? `Add your first ${props.singular ?? 'record'}`}
        </h2>
        {props.hint ? (
          <p className="text-muted-foreground max-w-md text-sm">{props.hint}</p>
        ) : null}
      </div>
      {props.action ?? null}
    </div>
  );
}
