'use client';

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import {
  BookmarkAdd02Icon,
  Loading03Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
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

import { formatNumber } from '~/lib/format';

import {
  LIST_NAME_MAX_LENGTH,
  LIST_PRACTICES_MAX_PER_CALL,
  type ListActionError,
  ListNameFormSchema,
  type ListNameFormValues,
  type ListReference,
} from '../_lib/lists.schema';
import { chunkIds, uniqueIds } from '../_lib/save-to-list';
import {
  addPracticesToListAction,
  createListAction,
} from '../_lib/server/lists.actions';
import {
  SAVE_TO_LIST_QUERY_ROOT,
  SAVE_TO_LIST_ROWS_CLASS,
  SaveToListNoLists,
  SaveToListPanel,
  SaveToListRow,
  useSaveToListState,
} from './save-to-list-panel';

export interface SaveManyToListButtonProps {
  practiceIds: string[];
  onSaved?: (result: {
    listId: string;
    listName: string;
    added: number;
  }) => void;
  size?: ButtonProps['size'];
  variant?: ButtonProps['variant'];
  className?: string;
}

/** A refusal from one of the calls, carried out of the batch loop. */
class ListSaveError extends Error {
  constructor(readonly error: ListActionError) {
    super(error.message);
  }
}

/**
 * Save a selection of practices to one list: `Save to list` with the
 * count, off with nothing selected. Its popover picks one of the user's
 * lists or names a new one; the confirm adds every practice in calls of at
 * most 500, then a toast says how many were added and how many the list
 * already held, `onSaved` runs and the popover closes. A visitor sees the
 * same sign-in prompt as the single button.
 */
export function SaveManyToListButton({
  practiceIds,
  onSaved,
  size,
  variant = 'outline',
  className,
}: SaveManyToListButtonProps) {
  const { t } = useTranslation('lists');
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const query = useSaveToListState(null, open);

  const ids = uniqueIds(practiceIds);
  const count = ids.length;

  const form = useForm({
    resolver: zodResolver(ListNameFormSchema),
    defaultValues: { name: '' },
  });
  const newName = useWatch({ control: form.control, name: 'name' });

  function close() {
    setOpen(false);
    setSelectedId(null);
    form.reset({ name: '' });
  }

  function onOpenChange(next: boolean) {
    // A save in flight keeps the popover open until it answers.
    if (saving) return;

    if (next) setOpen(true);
    else close();
  }

  /** Adds the remaining batches to `list`, one call each, on top of the
   * counts from the call that made it (`first`). */
  async function addAll(
    list: ListReference,
    batches: string[][],
    first: { added: number; alreadyInList: number },
  ) {
    let added = first.added;
    let alreadyInList = first.alreadyInList;

    for (const batch of batches) {
      const result = await addPracticesToListAction({
        listId: list.id,
        practiceIds: batch,
      });

      if (!result.ok) throw new ListSaveError(result.error);

      added += result.added;
      alreadyInList += result.alreadyInList;
    }

    return { added, alreadyInList };
  }

  async function save(target: { listId: string } | { name: string }) {
    setSaving(true);

    try {
      const batches = chunkIds(ids, LIST_PRACTICES_MAX_PER_CALL);
      let list: ListReference;
      let first = { added: 0, alreadyInList: 0 };
      let rest = batches;

      if ('name' in target) {
        const [firstBatch, ...later] = batches;
        const created = await createListAction({
          name: target.name,
          description: '',
          practiceIds: firstBatch ?? [],
        });

        if (!created.ok) {
          if (created.error.field) {
            form.setError(created.error.field, {
              message: created.error.message,
            });
            return;
          }

          throw new ListSaveError(created.error);
        }

        list = created.list;
        first = { added: created.added, alreadyInList: created.alreadyInList };
        rest = later;
      } else {
        const option = query.data?.signedIn
          ? query.data.lists.find((item) => item.id === target.listId)
          : undefined;

        list = { id: target.listId, name: option?.name ?? '' };
      }

      const totals = await addAll(list, rest, first);

      void queryClient.invalidateQueries({ queryKey: SAVE_TO_LIST_QUERY_ROOT });

      toast.success(
        t('save.many.addedTo', {
          count: totals.added,
          formatted: formatNumber(totals.added),
          name: list.name,
        }),
        {
          description:
            totals.alreadyInList > 0
              ? t('save.alreadyInList', {
                  count: totals.alreadyInList,
                  formatted: formatNumber(totals.alreadyInList),
                })
              : undefined,
        },
      );

      onSaved?.({ listId: list.id, listName: list.name, added: totals.added });

      close();
    } catch (error) {
      const message =
        error instanceof ListSaveError
          ? t(error.error.message, { defaultValue: error.error.message })
          : error instanceof Error && error.message
            ? error.message
            : t('errors.failed');

      toast.error(message);
    } finally {
      setSaving(false);
    }
  }

  function confirm() {
    if (selectedId) {
      void save({ listId: selectedId });
      return;
    }

    void form.handleSubmit(({ name }: ListNameFormValues) => save({ name }))();
  }

  const ready = !!selectedId || !!newName.trim();

  return (
    <Popover open={open} onOpenChange={onOpenChange}>
      <PopoverTrigger asChild>
        <Button
          variant={variant}
          size={size}
          disabled={count === 0}
          className={cn('cursor-pointer gap-2', className)}
          data-test={'save-many-to-list-button'}
        >
          <HugeiconsIcon icon={BookmarkAdd02Icon} size={16} strokeWidth={2} />
          <Trans i18nKey={'lists:save.many.button'} />
          <span
            className={
              'bg-muted text-foreground rounded-full px-2 py-0.5 text-xs font-medium tabular-nums'
            }
          >
            {formatNumber(count)}
          </span>
        </Button>
      </PopoverTrigger>

      <PopoverContent
        align={'end'}
        className={'w-80 p-0'}
        data-test={'save-many-to-list-popover'}
      >
        <SaveToListPanel
          query={query}
          title={<Trans i18nKey={'lists:save.many.pick'} />}
        >
          {(lists) => (
            <>
              {lists.length === 0 ? (
                <SaveToListNoLists />
              ) : (
                <div
                  className={SAVE_TO_LIST_ROWS_CLASS}
                  role={'group'}
                  aria-label={t('save.listsLabel')}
                >
                  {lists.map((list) => (
                    <SaveToListRow
                      key={list.id}
                      list={list}
                      checked={selectedId === list.id}
                      disabled={saving}
                      onCheckedChange={(checked) => {
                        setSelectedId(checked ? list.id : null);
                        if (checked) form.reset({ name: '' });
                      }}
                    />
                  ))}
                </div>
              )}

              <Form {...form}>
                <form
                  onSubmit={(event) => {
                    event.preventDefault();
                    event.stopPropagation();
                    confirm();
                  }}
                  className={'flex flex-col gap-3 border-t p-3'}
                  data-test={'save-many-to-list-form'}
                  noValidate
                >
                  <FormField
                    control={form.control}
                    name={'name'}
                    render={({ field }) => (
                      <FormItem className={'gap-y-1.5'}>
                        <FormLabel className={'text-sm font-medium'}>
                          <Trans i18nKey={'lists:save.many.newList'} />
                        </FormLabel>
                        <FormControl>
                          <Input
                            maxLength={LIST_NAME_MAX_LENGTH}
                            placeholder={t('save.newListPlaceholder')}
                            autoComplete={'off'}
                            disabled={saving}
                            data-test={'save-many-to-list-new-name'}
                            {...field}
                            onChange={(event) => {
                              field.onChange(event);
                              if (event.target.value) setSelectedId(null);
                            }}
                          />
                        </FormControl>
                        <FormMessage
                          data-test={'save-many-to-list-new-error'}
                        />
                      </FormItem>
                    )}
                  />

                  <Button
                    type={'submit'}
                    className={'w-full cursor-pointer gap-2'}
                    disabled={!ready || saving}
                    data-test={'save-many-to-list-confirm'}
                  >
                    {saving ? (
                      <HugeiconsIcon
                        icon={Loading03Icon}
                        size={16}
                        strokeWidth={2}
                        className={'animate-spin'}
                      />
                    ) : null}
                    <Trans
                      i18nKey={'lists:save.many.confirm'}
                      count={count}
                      values={{ formatted: formatNumber(count) }}
                    />
                  </Button>
                </form>
              </Form>
            </>
          )}
        </SaveToListPanel>
      </PopoverContent>
    </Popover>
  );
}
