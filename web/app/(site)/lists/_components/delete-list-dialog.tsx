'use client';

import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@kit/ui/dialog';
import { Trans } from '@kit/ui/trans';

/**
 * "Are you sure" before a list goes, on the confirm dialog recipe: the
 * title over a divider, the sentence at `text-lg` with `This cannot be
 * undone.` under it, then the red `Delete list` first and an outline
 * `Cancel`, both pills, on the left.
 */
export function DeleteListDialog({
  open,
  onOpenChange,
  listName,
  onConfirm,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  listName: string;
  onConfirm: () => void;
}) {
  const { t } = useTranslation('lists');

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        aria-describedby={undefined}
        className={
          'flex max-h-[calc(100dvh-2rem)] flex-col gap-0 overflow-y-auto p-0 sm:max-w-xl'
        }
      >
        <DialogHeader className={'border-b px-6 py-5 sm:px-10'}>
          <DialogTitle>
            <Trans i18nKey={'lists:delete.title'} />
          </DialogTitle>
        </DialogHeader>

        <div className={'flex flex-col gap-6 px-6 pt-6 pb-8 sm:px-10'}>
          <div className={'flex flex-col gap-1 text-lg'}>
            <p className={'break-words'}>
              {/* Through `t`, so the list's name (the user's own text) is
                  plain text, never parsed as markup. */}
              {t('delete.body', { name: listName })}
            </p>
            <p className={'text-destructive font-semibold'}>
              <Trans i18nKey={'lists:delete.warning'} />
            </p>
          </div>

          <div className={'flex flex-wrap items-center gap-2'}>
            <Button
              variant={'destructive'}
              size={'lg'}
              shape={'pill'}
              className={'cursor-pointer'}
              onClick={onConfirm}
              data-test={'delete-list-confirm'}
            >
              <Trans i18nKey={'lists:delete.confirm'} />
            </Button>

            <Button
              variant={'outline'}
              size={'lg'}
              shape={'pill'}
              className={'cursor-pointer'}
              onClick={() => onOpenChange(false)}
              data-test={'delete-list-cancel'}
            >
              <Trans i18nKey={'lists:delete.cancel'} />
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
