'use client';

import { useState } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@kit/ui/dialog';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@kit/ui/form';
import { Input } from '@kit/ui/input';
import { toast } from '@kit/ui/sonner';
import { Textarea } from '@kit/ui/textarea';
import { Trans } from '@kit/ui/trans';

import {
  LIST_DESCRIPTION_MAX_LENGTH,
  LIST_NAME_MAX_LENGTH,
  type ListActionResult,
  ListFormSchema,
  type ListFormValues,
  type ListReference,
} from '../_lib/lists.schema';

/**
 * The New list and Edit list dialog: the name (required) and a
 * description, ghost Cancel and the primary on the right. It stays open
 * while the server answers, so a duplicate name lands under the field and a
 * failure keeps the draft; it closes on success.
 */
export function ListFormDialog({
  open,
  onOpenChange,
  mode,
  defaultValues,
  onSubmit,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  mode: 'create' | 'edit';
  defaultValues?: ListFormValues;
  /** Saves the draft; the dialog closes when it answers `ok`. */
  onSubmit: (
    values: ListFormValues,
  ) => Promise<ListActionResult<{ list: ListReference }>>;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={
          'flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-y-auto p-0 sm:max-w-lg'
        }
      >
        {open ? (
          <ListForm
            mode={mode}
            defaultValues={defaultValues}
            onCancel={() => onOpenChange(false)}
            onDone={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        ) : null}
      </DialogContent>
    </Dialog>
  );
}

function ListForm({
  mode,
  defaultValues,
  onCancel,
  onDone,
  onSubmit,
}: {
  mode: 'create' | 'edit';
  defaultValues?: ListFormValues;
  onCancel: () => void;
  onDone: () => void;
  onSubmit: (
    values: ListFormValues,
  ) => Promise<ListActionResult<{ list: ListReference }>>;
}) {
  const { t } = useTranslation('lists');
  const [pending, setPending] = useState(false);

  const form = useForm({
    resolver: zodResolver(ListFormSchema),
    defaultValues: defaultValues ?? { name: '', description: '' },
  });

  async function submit(values: ListFormValues) {
    setPending(true);

    try {
      const result = await onSubmit(values);

      if (result.ok) {
        onDone();
        return;
      }

      if (result.error.field) {
        form.setError(
          result.error.field,
          { message: result.error.message },
          { shouldFocus: true },
        );
        return;
      }

      toast.error(
        t(result.error.message, { defaultValue: result.error.message }),
      );
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('errors.failed'),
      );
    } finally {
      setPending(false);
    }
  }

  return (
    <>
      <DialogHeader className={'border-b px-6 py-5'}>
        <DialogTitle>
          <Trans
            i18nKey={
              mode === 'create' ? 'lists:form.newTitle' : 'lists:form.editTitle'
            }
          />
        </DialogTitle>
      </DialogHeader>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(submit)}
          className={'flex flex-col'}
          data-test={'list-form'}
          noValidate
        >
          <div className={'flex flex-col gap-y-5 px-6 py-5'}>
            <FormField
              control={form.control}
              name={'name'}
              render={({ field }) => (
                <FormItem className={'min-w-0 gap-y-1.5'}>
                  <FormLabel className={'text-sm font-medium'}>
                    <Trans i18nKey={'lists:form.name'} />
                    <span aria-hidden className={'text-destructive ml-0.5'}>
                      *
                    </span>
                  </FormLabel>
                  <FormControl>
                    <Input
                      maxLength={LIST_NAME_MAX_LENGTH}
                      placeholder={t('form.namePlaceholder')}
                      autoFocus
                      autoComplete={'off'}
                      data-test={'list-form-name'}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage data-test={'list-form-name-error'} />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name={'description'}
              render={({ field }) => (
                <FormItem className={'min-w-0 gap-y-1.5'}>
                  <FormLabel className={'text-sm font-medium'}>
                    <Trans i18nKey={'lists:form.description'} />
                  </FormLabel>
                  <FormControl>
                    <Textarea
                      maxLength={LIST_DESCRIPTION_MAX_LENGTH}
                      rows={3}
                      placeholder={t('form.descriptionPlaceholder')}
                      data-test={'list-form-description'}
                      {...field}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
          </div>

          <div
            className={'flex items-center justify-end gap-2 border-t px-6 py-4'}
          >
            <Button
              type={'button'}
              variant={'ghost'}
              className={'cursor-pointer'}
              onClick={onCancel}
              data-test={'list-form-cancel'}
            >
              <Trans i18nKey={'lists:form.cancel'} />
            </Button>

            <Button
              type={'submit'}
              className={'cursor-pointer'}
              disabled={pending}
              data-test={'list-form-submit'}
            >
              <Trans
                i18nKey={
                  mode === 'create' ? 'lists:form.create' : 'lists:form.save'
                }
              />
            </Button>
          </div>
        </form>
      </Form>
    </>
  );
}
