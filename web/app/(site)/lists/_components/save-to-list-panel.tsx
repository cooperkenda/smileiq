'use client';

import Link from 'next/link';
import { usePathname, useSearchParams } from 'next/navigation';

import { useQuery } from '@tanstack/react-query';

import { Button } from '@kit/ui/button';
import { Checkbox } from '@kit/ui/checkbox';
import { Skeleton } from '@kit/ui/skeleton';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import type { SaveToListOption, SaveToListState } from '../_lib/lists.schema';
import { signInHref } from '../_lib/save-to-list';
import { loadSaveToListStateAction } from '../_lib/server/lists.actions';

/**
 * What the two save buttons (`SaveToListButton`, `SaveManyToListButton`)
 * share: the query that loads the user's lists, the panel that shows it
 * loading, failed or signed out, the sign-in prompt and the list rows.
 */

/** Every save button query sits under this key; invalidate it after a save. */
export const SAVE_TO_LIST_QUERY_ROOT = ['lead-lists', 'save-state'] as const;

export function saveToListQueryKey(practiceId: string | null) {
  return [...SAVE_TO_LIST_QUERY_ROOT, practiceId] as const;
}

/**
 * The user's lists, and for one practice whether each list holds it.
 * `enabled` false waits (the many button loads only once opened).
 */
export function useSaveToListState(practiceId: string | null, enabled = true) {
  return useQuery({
    queryKey: saveToListQueryKey(practiceId),
    queryFn: () => loadSaveToListStateAction(practiceId ? { practiceId } : {}),
    enabled,
    staleTime: 30 * 1000,
  });
}

/**
 * The popover's frame: the title over a divider, then the body for the
 * query's state. Signed in, `children` draws the lists.
 */
export function SaveToListPanel({
  query,
  title,
  children,
}: {
  query: ReturnType<typeof useSaveToListState>;
  title: React.ReactNode;
  children: (lists: SaveToListOption[]) => React.ReactNode;
}) {
  const state: SaveToListState | undefined = query.data;

  if (state && !state.signedIn) return <SaveSignInPrompt />;

  return (
    <div className={'flex flex-col'}>
      <div className={'border-b px-4 py-3'}>
        <p className={'text-base font-semibold'}>{title}</p>
      </div>

      {state?.signedIn ? (
        children(state.lists)
      ) : query.isError ? (
        <div className={'flex flex-col items-start gap-2 px-4 py-4'}>
          <p className={'text-muted-foreground text-sm'}>
            <Trans i18nKey={'lists:save.loadFailed'} />
          </p>
          <Button
            variant={'outline'}
            size={'sm'}
            className={'cursor-pointer'}
            onClick={() => void query.refetch()}
            data-test={'save-to-list-retry'}
          >
            <Trans i18nKey={'lists:save.retry'} />
          </Button>
        </div>
      ) : (
        <div className={'flex flex-col gap-2 p-3'} aria-hidden>
          {Array.from({ length: 3 }, (_, index) => (
            <div key={index} className={'flex h-7 items-center gap-2 px-1'}>
              <Skeleton className={'size-4'} />
              <Skeleton className={'h-4 flex-1'} />
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

/**
 * Saving needs an account: says so, with `Sign in` that comes back to this
 * page, query string included.
 */
export function SaveSignInPrompt() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const search = searchParams.toString();

  return (
    <div
      className={'flex flex-col gap-3 p-4'}
      data-test={'save-to-list-signed-out'}
    >
      <div className={'flex flex-col gap-1'}>
        <p className={'text-base font-semibold'}>
          <Trans i18nKey={'lists:save.signInTitle'} />
        </p>
        <p className={'text-muted-foreground text-sm'}>
          <Trans i18nKey={'lists:save.signInBody'} />
        </p>
      </div>

      <Button asChild className={'w-fit cursor-pointer'}>
        <Link
          href={signInHref(pathname, search ? `?${search}` : '')}
          data-test={'save-to-list-sign-in'}
        >
          <Trans i18nKey={'lists:save.signIn'} />
        </Link>
      </Button>
    </div>
  );
}

/** The rows' scroller: five rows, then it scrolls. */
export const SAVE_TO_LIST_ROWS_CLASS =
  'flex max-h-60 flex-col overflow-y-auto p-1';

/**
 * One list as a ticked row: the box, the name and its practice count. The
 * whole row is the box's label, so a click anywhere on it toggles.
 */
export function SaveToListRow({
  list,
  checked,
  disabled,
  onCheckedChange,
}: {
  list: SaveToListOption;
  checked: boolean;
  disabled?: boolean;
  onCheckedChange: (checked: boolean) => void;
}) {
  return (
    <label
      className={cn(
        'hover:bg-accent flex min-h-9 cursor-pointer items-center gap-2 rounded-md px-2 text-sm transition-colors',
        disabled && 'cursor-not-allowed opacity-50 hover:bg-transparent',
      )}
      data-test={'save-to-list-row'}
      data-list-id={list.id}
    >
      <Checkbox
        checked={checked}
        disabled={disabled}
        onCheckedChange={(value) => onCheckedChange(value === true)}
        data-test={'save-to-list-checkbox'}
      />
      <span className={'min-w-0 flex-1 truncate'}>{list.name}</span>
      <span className={'text-muted-foreground text-xs tabular-nums'}>
        {list.practiceCount}
      </span>
    </label>
  );
}

/** The muted line in place of rows when the user has no list yet. */
export function SaveToListNoLists() {
  return (
    <p className={'text-muted-foreground px-4 py-3 text-sm'}>
      <Trans i18nKey={'lists:save.noLists'} />
    </p>
  );
}
