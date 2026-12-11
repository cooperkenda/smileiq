'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import {
  Delete02Icon,
  Download01Icon,
  PencilEdit02Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { toast } from '@kit/ui/sonner';
import { Trans } from '@kit/ui/trans';

import type { ListFormValues } from '../_lib/lists.schema';
import {
  deleteListAction,
  updateListAction,
} from '../_lib/server/lists.actions';
import { DeleteListDialog } from './delete-list-dialog';
import { ListFormDialog } from './list-form-dialog';

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * A list page's actions: `Export CSV` (a plain download link), `Edit` (the
 * list form) and `Delete` (the confirm dialog, then back to `/lists`).
 */
export function ListActions({
  list,
}: {
  list: { id: string; name: string; description: string | null };
}) {
  const { t } = useTranslation('lists');
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);

  async function save(values: ListFormValues) {
    const result = await updateListAction({ id: list.id, ...values });

    if (result.ok) toast.success(t('toasts.saved'));

    return result;
  }

  function remove() {
    setDeleting(false);
    const toastId = toast.loading(t('toasts.deleting'));

    void deleteListAction({ id: list.id })
      .then((result) => {
        if (!result.ok) {
          toast.error(
            t(result.error.message, { defaultValue: result.error.message }),
            { id: toastId },
          );
          return;
        }

        toast.success(t('toasts.deleted'), { id: toastId });
        router.replace('/lists');
      })
      .catch((error: unknown) =>
        toast.error(errorText(error, t('errors.failed')), { id: toastId }),
      );
  }

  return (
    <>
      <div className={'flex flex-wrap items-center gap-2'}>
        <Button asChild variant={'outline'} className={'cursor-pointer gap-2'}>
          <a
            href={`/lists/${list.id}/export`}
            download
            data-test={'list-export'}
          >
            <HugeiconsIcon icon={Download01Icon} size={16} strokeWidth={2} />
            <Trans i18nKey={'lists:detail.export'} />
          </a>
        </Button>

        <Button
          variant={'outline'}
          className={'cursor-pointer gap-2'}
          onClick={() => setEditing(true)}
          data-test={'list-edit'}
        >
          <HugeiconsIcon icon={PencilEdit02Icon} size={16} strokeWidth={2} />
          <Trans i18nKey={'lists:detail.edit'} />
        </Button>

        <Button
          variant={'outline'}
          className={
            'text-destructive hover:text-destructive cursor-pointer gap-2'
          }
          onClick={() => setDeleting(true)}
          data-test={'list-delete'}
        >
          <HugeiconsIcon icon={Delete02Icon} size={16} strokeWidth={2} />
          <Trans i18nKey={'lists:detail.delete'} />
        </Button>
      </div>

      <ListFormDialog
        open={editing}
        onOpenChange={setEditing}
        mode={'edit'}
        defaultValues={{
          name: list.name,
          description: list.description ?? '',
        }}
        onSubmit={save}
      />

      <DeleteListDialog
        open={deleting}
        onOpenChange={setDeleting}
        listName={list.name}
        onConfirm={remove}
      />
    </>
  );
}
