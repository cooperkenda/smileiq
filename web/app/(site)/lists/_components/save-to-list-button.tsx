'use client';

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookmarkAdd02Icon,
  BookmarkCheck02Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button, type ButtonProps } from '@kit/ui/button';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Input } from '@kit/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@kit/ui/popover';
import { toast } from '@kit/ui/sonner';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import {
  LIST_NAME_MAX_LENGTH,
  ListNameFormSchema,
  type ListNameFormValues,
  type SaveToListOption,
  type SaveToListState,
} from '../_lib/lists.schema';
import {
  addPracticesToListAction,
  createListAction,
  removePracticeFromListAction,
} from '../_lib/server/lists.actions';
import {
  SAVE_TO_LIST_QUERY_ROOT,
  SAVE_TO_LIST_ROWS_CLASS,
  SaveToListNoLists,
  SaveToListPanel,
  SaveToListRow,
  saveToListQueryKey,
  useSaveToListState,
} from './save-to-list-panel';

export interface SaveToListButtonProps {
  practiceId: string;
  /** Names the practice in the button's accessible label. */
  practiceName?: string;
  size?: ButtonProps['size'];
  variant?: ButtonProps['variant'];
  className?: string;
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * Save one practice to lists. The button reads `Saved` once the practice is
 * in a list. Its popover lists the user's lists, each ticked when it holds
 * the practice: a tick saves and an untick removes at once (optimistic, an
 * error toast and the old state back on failure), and the `New list` field
 * makes a list with the practice in it. A visitor sees why saving needs an
 * account and a `Sign in` that comes back here.
 */
export function SaveToListButton({
  practiceId,
  practiceName,
  size,
  variant = 'outline',
  className,
}: SaveToListButtonProps) {
  const { t } = useTranslation('lists');
  const queryClient = useQueryClient();
  const query = useSaveToListState(practiceId);
  const [open, setOpen] = useState(false);
  // Lists with a save in flight: their row waits, so a rollback never
  // undoes a second toggle made meanwhile.
  const [pending, setPending] = useState<ReadonlySet<string>>(() => new Set());

  const queryKey = saveToListQueryKey(practiceId);
  const lists = query.data?.signedIn ? query.data.lists : [];
  const saved = lists.some((list) => list.containsPractice);

  function setLists(update: (lists: SaveToListOption[]) => SaveToListOption[]) {
    queryClient.setQueryData<SaveToListState>(queryKey, (current) =>
      current?.signedIn
        ? { ...current, lists: update(current.lists) }
        : current,
    );
  }

  function setListContains(listId: string, contains: boolean) {
    setLists((current) =>
      current.map((list) =>
        list.id === listId && list.containsPractice !== contains
          ? {
              ...list,
              containsPractice: contains,
              practiceCount: Math.max(
                0,
                list.practiceCount + (contains ? 1 : -1),
              ),
            }
          : list,
      ),
    );
  }

  function markPending(listId: string, on: boolean) {
    setPending((current) => {
      const next = new Set(current);
      if (on) next.add(listId);
      else next.delete(listId);
      return next;
    });
  }

  /** The other save buttons' reads are stale now; this one is current. */
  function invalidateOthers() {
    void queryClient.invalidateQueries({
      queryKey: SAVE_TO_LIST_QUERY_ROOT,
      predicate: (other) => other.queryKey[2] !== practiceId,
    });
  }

  function toggle(list: SaveToListOption, contains: boolean) {
    if (pending.has(list.id)) return;

    setListContains(list.id, contains);
    markPending(list.id, true);

    const rollback = (message: string) => {
      setListContains(list.id, !contains);
      toast.error(message);
    };

    const request = contains
      ? addPracticesToListAction({ listId: list.id, practiceIds: [practiceId] })
      : removePracticeFromListAction({ listId: list.id, practiceId });

    void request
      .then((result) => {
        if (!result.ok) {
          rollback(
            t(result.error.message, { defaultValue: result.error.message }),
          );
          return;
        }

        invalidateOthers();
      })
      .catch((error: unknown) => rollback(errorText(error, t('errors.failed'))))
      .finally(() => markPending(list.id, false));
  }

  const label = saved ? t('save.saved') : t('save.button');

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          size={size}
          className={cn('cursor-pointer gap-2', className)}
          aria-label={practiceName ? `${label}: ${practiceName}` : undefined}
          data-test={'save-to-list-button'}
          data-saved={saved ? 'true' : 'false'}
        >
          <HugeiconsIcon
            icon={saved ? BookmarkCheck02Icon : BookmarkAdd02Icon}
            size={16}
            strokeWidth={2}
          />
          {size === 'icon' ? <span className={'sr-only'}>{label}</span> : label}
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align={'end'}
        className={'w-80 p-0'}
        data-test={'save-to-list-popover'}
      >
        <SaveToListPanel
          query={query}
          title={<Trans i18nKey={'lists:save.title'} />}
        >
          {(options) => (
            <>
              {options.length === 0 ? (
                <SaveToListNoLists />
              ) : (
                <div
                  className={SAVE_TO_LIST_ROWS_CLASS}
                  role={'group'}
                  aria-label={t('save.listsLabel')}
                >
                  {options.map((list) => (
                    <SaveToListRow
                      key={list.id}
                      list={list}
                      checked={list.containsPractice}
                      disabled={pending.has(list.id)}
                      onCheckedChange={(contains) => toggle(list, contains)}
                    />
                  ))}
                </div>
              )}

              <NewListField
                practiceId={practiceId}
                onCreated={(list) => {
                  setLists((current) =>
                    [...current, list].sort((a, b) =>
                      a.name.localeCompare(b.name),
                    ),
                  );
                  invalidateOthers();
                }}
              />
            </>
          )}
        </SaveToListPanel>
      </PopoverContent>
    </Popover>
  );
}

/**
 * The one line `New list` field under the rows: a name and `Create`, which
 * makes the list with the practice already in it. A name the user already
 * has is an error under the field.
 */
function NewListField({
  practiceId,
  onCreated,
}: {
  practiceId: string;
  onCreated: (list: SaveToListOption) => void;
}) {
  const { t } = useTranslation('lists');
  const [saving, setSaving] = useState(false);

  const form = useForm({
    resolver: zodResolver(ListNameFormSchema),
    defaultValues: { name: '' },
  });

  async function create({ name }: ListNameFormValues) {
    setSaving(true);

    try {
      const result = await createListAction({
        name,
        description: '',
        practiceIds: [practiceId],
      });

      if (!result.ok) {
        if (result.error.field) {
          form.setError(result.error.field, { message: result.error.message });
        } else {
          toast.error(
            t(result.error.message, { defaultValue: result.error.message }),
          );
        }
        return;
      }

      onCreated({
        id: result.list.id,
        name: result.list.name,
        practiceCount: result.added + result.alreadyInList,
        containsPractice: true,
      });
      form.reset({ name: '' });
      toast.success(t('save.savedTo', { name: result.list.name }));
    } catch (error) {
      toast.error(errorText(error, t('errors.failed')));
    } finally {
      setSaving(false);
    }
  }

  return (
    <Form {...form}>
      <form
        onSubmit={(event) => {
          // The popover may sit inside another form: keep the submit here.
          event.stopPropagation();
          void form.handleSubmit(create)(event);
        }}
        className={'border-t p-3'}
        data-test={'save-to-list-new-form'}
        noValidate
      >
        <FormField
          control={form.control}
          name={'name'}
          render={({ field }) => (
            <FormItem className={'gap-y-1.5'}>
              <FormLabel className={'text-sm font-medium'}>
                <Trans i18nKey={'lists:save.newListLabel'} />
              </FormLabel>
              <div className={'flex items-center gap-2'}>
                <FormControl>
                  <Input
                    maxLength={LIST_NAME_MAX_LENGTH}
                    placeholder={t('save.newListPlaceholder')}
                    autoComplete={'off'}
                    data-test={'save-to-list-new-name'}
                    {...field}
                  />
                </FormControl>
                <Button
                  type={'submit'}
                  className={'cursor-pointer'}
                  disabled={saving}
                  data-test={'save-to-list-new-submit'}
                >
                  <Trans i18nKey={'lists:save.create'} />
                </Button>
              </div>
              <FormMessage data-test={'save-to-list-new-error'} />
            </FormItem>
          )}
        />
      </form>
    </Form>
  );
}
