'use client';

import { useState } from 'react';

import { useRouter } from 'next/navigation';

import { Add01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { toast } from '@kit/ui/sonner';
import { Trans } from '@kit/ui/trans';

import type { ListFormValues } from '../_lib/lists.schema';
import { createListAction } from '../_lib/server/lists.actions';
import { ListFormDialog } from './list-form-dialog';

/**
 * The solid `New list` action and its dialog. The new list shows on
 * `/lists` as the action revalidates it; the toast offers to open it.
 */
export function NewListButton({
  dataTest = 'new-list-button',
}: {
  dataTest?: string;
}) {
  const { t } = useTranslation('lists');
  const router = useRouter();
  const [open, setOpen] = useState(false);

  async function create(values: ListFormValues) {
    const result = await createListAction(values);

    if (result.ok) {
      const href = `/lists/${result.list.id}`;

      toast.success(t('toasts.created'), {
        action: { label: t('toasts.open'), onClick: () => router.push(href) },
      });
    }

    return result;
  }

  return (
    <>
      <Button
        className={'cursor-pointer gap-2'}
        onClick={() => setOpen(true)}
        data-test={dataTest}
      >
        <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
        <Trans i18nKey={'lists:newList'} />
      </Button>

      <ListFormDialog
        open={open}
        onOpenChange={setOpen}
        mode={'create'}
        onSubmit={create}
      />
    </>
  );
}
