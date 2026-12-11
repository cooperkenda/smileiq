import Link from 'next/link';
import { notFound } from 'next/navigation';

import { LeftToRightListBulletIcon } from '@hugeicons-pro/core-stroke-standard';

import { Badge } from '@kit/ui/badge';
import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';

import { ListEmptyState } from '~/components/list-empty-state';
import { formatDate, formatNumber } from '~/lib/format';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';

import { SITE_PAGE_TITLE_CLASS } from '../../_components/site-page';
import { loadList, requireListsUser } from '../_lib/server/lists.loader';
import { ListActions } from './list-actions';
import { ListPracticesTable } from './list-practices-table';

/**
 * One of the user's lists: the name with its count, the description and
 * when it changed, the actions, then its practices (or the empty state
 * pointing to `/practices`). A visitor is sent to sign in and back; an id
 * that is not one of the user's lists is the not-found page, whether or
 * not it exists.
 */
export async function ListDetail({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  await requireListsUser(`/lists/${encodeURIComponent(id)}`);

  const [list, i18n] = await Promise.all([
    loadList(id),
    createI18nServerInstance(),
  ]);

  if (!list) notFound();

  const count = list.practices.length;

  return (
    <div className={'flex flex-col gap-6'}>
      <header
        className={
          'flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'
        }
      >
        <div className={'flex min-w-0 flex-col gap-2'}>
          <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
            <h1
              className={`${SITE_PAGE_TITLE_CLASS} min-w-0 break-words`}
              data-test={'list-name'}
            >
              {list.name}
            </h1>

            <Badge
              variant={'neutral'}
              className={'tabular-nums'}
              data-test={'list-count'}
            >
              <Trans
                i18nKey={'lists:practiceCount'}
                count={count}
                values={{ formatted: formatNumber(count) }}
              />
            </Badge>
          </div>

          {list.description ? (
            <p
              className={
                'text-muted-foreground max-w-2xl break-words whitespace-pre-line'
              }
              data-test={'list-description'}
            >
              {list.description}
            </p>
          ) : null}

          <p className={'text-muted-foreground text-sm'}>
            <Trans
              i18nKey={'lists:detail.updated'}
              values={{ date: formatDate(list.updatedAt) }}
            />
          </p>
        </div>

        <ListActions
          list={{
            id: list.id,
            name: list.name,
            description: list.description,
          }}
        />
      </header>

      <div className={'bg-card shadow-card rounded-lg border'}>
        {count === 0 ? (
          <ListEmptyState
            variant={'first-run'}
            icon={LeftToRightListBulletIcon}
            title={i18n.t('lists:listEmpty.title')}
            hint={i18n.t('lists:listEmpty.hint')}
            className={'min-h-[40vh]'}
            action={
              <Button asChild className={'cursor-pointer'}>
                <Link href={'/practices'} data-test={'list-empty-browse'}>
                  <Trans i18nKey={'lists:listEmpty.browse'} />
                </Link>
              </Button>
            }
          />
        ) : (
          <div className={'px-4 py-2 sm:px-6'}>
            <ListPracticesTable
              listId={list.id}
              rows={list.practices.map((practice) => ({
                practiceId: practice.practiceId,
                name: practice.name,
                slug: practice.slug,
                city: practice.city,
                province: practice.province,
                ownershipType: practice.ownershipType,
                dso: practice.dso,
                phone: practice.phone,
                website: practice.website,
                domain: practice.domain,
                addedAt: practice.addedAt,
              }))}
            />
          </div>
        )}
      </div>
    </div>
  );
}
