'use client';

import { useState } from 'react';

import { Delete02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { toast } from '@kit/ui/sonner';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import type { Database } from '~/lib/database.types';
import { formatCityProvince, formatDate, stripProtocol } from '~/lib/format';

import { OwnershipLabel } from '../../_components/ownership-label';
import { PracticeFavicon } from '../../_components/practice-favicon';
import { EmptyValue } from '../../_components/provenance';
import {
  SiteTable,
  SiteTableCell,
  SiteTableHead,
  SiteTableRow,
} from '../../_components/site-table';
import { ExternalLink, TextLink } from '../../_components/text-link';
import {
  addPracticesToListAction,
  removePracticeFromListAction,
} from '../_lib/server/lists.actions';

type OwnershipType = Database['public']['Enums']['ownership_type'];

/** Each ownership type's dot, beside its label (never on its own). */
const OWNERSHIP_DOT_CLASS: Record<OwnershipType, string> = {
  independent: 'bg-ownership-independent',
  group: 'bg-ownership-group',
  dso: 'bg-ownership-dso',
  unknown: 'bg-ownership-unknown',
};

/** One practice in the list, as the table draws it. */
export interface ListTableRow {
  practiceId: string;
  name: string;
  slug: string | null;
  city: string | null;
  province: string | null;
  ownershipType: OwnershipType;
  dso: string | null;
  phone: string | null;
  website: string | null;
  domain: string | null;
  addedAt: string;
}

function errorText(error: unknown, fallback: string) {
  return error instanceof Error && error.message ? error.message : fallback;
}

/**
 * The practices in a list: the name (to its profile when it has one),
 * where it is, ownership, DSO, phone, website, when it was saved, and a
 * `Remove` per row. A remove hides the row at once, says so in a toast with
 * `Undo`, and brings the row back if the server refuses.
 */
export function ListPracticesTable({
  listId,
  rows,
}: {
  listId: string;
  rows: ListTableRow[];
}) {
  const { t } = useTranslation('lists');
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set());

  function setRowHidden(id: string, on: boolean) {
    setHidden((current) => {
      const next = new Set(current);
      if (on) next.add(id);
      else next.delete(id);
      return next;
    });
  }

  function undo(row: ListTableRow) {
    setRowHidden(row.practiceId, false);

    void addPracticesToListAction({ listId, practiceIds: [row.practiceId] })
      .then((result) => {
        if (!result.ok) {
          setRowHidden(row.practiceId, true);
          toast.error(
            t(result.error.message, { defaultValue: result.error.message }),
          );
        }
      })
      .catch((error: unknown) => {
        setRowHidden(row.practiceId, true);
        toast.error(errorText(error, t('errors.failed')));
      });
  }

  function remove(row: ListTableRow) {
    setRowHidden(row.practiceId, true);
    const toastId = toast.loading(t('toasts.removing'));

    const rollback = (message: string) => {
      setRowHidden(row.practiceId, false);
      toast.error(message, { id: toastId });
    };

    void removePracticeFromListAction({ listId, practiceId: row.practiceId })
      .then((result) => {
        if (!result.ok) {
          rollback(
            t(result.error.message, { defaultValue: result.error.message }),
          );
          return;
        }

        toast.success(t('toasts.removed', { name: row.name }), {
          id: toastId,
          action: { label: t('toasts.undo'), onClick: () => undo(row) },
        });
      })
      .catch((error: unknown) =>
        rollback(errorText(error, t('errors.failed'))),
      );
  }

  const visible = rows.filter((row) => !hidden.has(row.practiceId));

  return (
    <SiteTable
      head={
        <>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.practice'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.location'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.ownership'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.dso'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.phone'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.website'} />
          </SiteTableHead>
          <SiteTableHead>
            <Trans i18nKey={'lists:table.added'} />
          </SiteTableHead>
          <SiteTableHead>
            <span className={'sr-only'}>
              <Trans i18nKey={'lists:table.remove'} />
            </span>
          </SiteTableHead>
        </>
      }
    >
      {visible.map((row) => {
        const location = formatCityProvince(row.city, row.province);

        return (
          <SiteTableRow
            key={row.practiceId}
            data-test={'list-practice-row'}
            data-practice-id={row.practiceId}
          >
            <SiteTableCell className={'min-w-56'}>
              <span className={'flex min-w-0 items-center gap-3'}>
                <PracticeFavicon
                  domain={row.domain ?? row.website}
                  size={28}
                  className={'rounded-full'}
                />

                {row.slug ? (
                  <TextLink
                    href={`/practices/${row.slug}`}
                    className={'text-foreground'}
                    data-test={'list-practice-link'}
                  >
                    {row.name}
                  </TextLink>
                ) : (
                  <span className={'font-medium'}>{row.name}</span>
                )}
              </span>
            </SiteTableCell>

            <SiteTableCell className={'min-w-40'}>
              {location || <EmptyValue />}
            </SiteTableCell>

            <SiteTableCell className={'whitespace-nowrap'}>
              <span className={'inline-flex items-center gap-2'}>
                <span
                  aria-hidden
                  className={cn(
                    'size-2 shrink-0 rounded-full',
                    OWNERSHIP_DOT_CLASS[row.ownershipType],
                  )}
                />
                <OwnershipLabel type={row.ownershipType} />
              </span>
            </SiteTableCell>

            <SiteTableCell className={'min-w-32'}>
              {row.dso ?? <EmptyValue />}
            </SiteTableCell>

            <SiteTableCell className={'whitespace-nowrap tabular-nums'}>
              {row.phone ? (
                <a
                  href={`tel:${row.phone.replace(/[^\d+]/g, '')}`}
                  className={
                    'cursor-pointer underline-offset-4 hover:underline'
                  }
                >
                  {row.phone}
                </a>
              ) : (
                <EmptyValue />
              )}
            </SiteTableCell>

            <SiteTableCell className={'max-w-56'}>
              {row.website ? (
                <ExternalLink
                  href={row.website}
                  className={'block max-w-full truncate'}
                >
                  {stripProtocol(row.website)}
                </ExternalLink>
              ) : (
                <EmptyValue />
              )}
            </SiteTableCell>

            <SiteTableCell
              className={'text-muted-foreground whitespace-nowrap tabular-nums'}
            >
              {formatDate(row.addedAt)}
            </SiteTableCell>

            <SiteTableCell className={'text-right'}>
              <Button
                variant={'ghost'}
                size={'sm'}
                className={'cursor-pointer gap-1.5'}
                aria-label={t('table.removeLabel', { name: row.name })}
                onClick={() => remove(row)}
                data-test={'list-practice-remove'}
              >
                <HugeiconsIcon icon={Delete02Icon} size={14} strokeWidth={2} />
                <Trans i18nKey={'lists:table.remove'} />
              </Button>
            </SiteTableCell>
          </SiteTableRow>
        );
      })}
    </SiteTable>
  );
}
