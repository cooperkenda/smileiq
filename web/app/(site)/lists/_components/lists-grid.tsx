import Link from 'next/link';

import { LeftToRightListBulletIcon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Badge } from '@kit/ui/badge';
import { Button } from '@kit/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@kit/ui/card';
import { Trans } from '@kit/ui/trans';

import { ListEmptyState } from '~/components/list-empty-state';
import { formatDate, formatNumber } from '~/lib/format';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';

import { type ListSummary, loadMyLists } from '../_lib/server/lists.loader';
import { LISTS_GRID_CLASS } from './lists-grid-skeleton';
import { NewListButton } from './new-list-button';

/**
 * The user's lists as cards, most recently changed first: the name, the
 * description, the practice count and when it last changed. None yet is
 * the first-run state with the real `New list`.
 */
export async function ListsGrid() {
  const [lists, i18n] = await Promise.all([
    loadMyLists(),
    createI18nServerInstance(),
  ]);

  if (lists.length === 0) {
    return (
      <div className={'bg-card shadow-card rounded-lg border'}>
        <ListEmptyState
          variant={'first-run'}
          icon={LeftToRightListBulletIcon}
          title={i18n.t('lists:empty.title')}
          hint={i18n.t('lists:empty.hint')}
          action={
            <div className={'flex flex-wrap justify-center gap-2'}>
              <NewListButton dataTest={'lists-empty-new-list'} />

              <Button asChild variant={'outline'} className={'cursor-pointer'}>
                <Link href={'/practices'} data-test={'lists-empty-browse'}>
                  <Trans i18nKey={'lists:empty.browse'} />
                </Link>
              </Button>
            </div>
          }
        />
      </div>
    );
  }

  return (
    <ul className={LISTS_GRID_CLASS} data-test={'lists-grid'}>
      {lists.map((list) => (
        <li key={list.id}>
          <Link
            href={`/lists/${list.id}`}
            className={
              'group focus-visible:ring-ring block h-full cursor-pointer rounded-lg focus-visible:ring-2 focus-visible:outline-hidden'
            }
            data-test={'list-card-link'}
          >
            <ListCard list={list} />
          </Link>
        </li>
      ))}
    </ul>
  );
}

function ListCard({ list }: { list: ListSummary }) {
  return (
    <Card
      className={
        'group-hover:border-foreground/30 flex h-full flex-col transition-colors'
      }
    >
      <CardHeader className={'flex-1'}>
        <CardTitle
          className={'flex min-w-0 items-center gap-2 text-base'}
          data-test={'list-card-name'}
        >
          <HugeiconsIcon
            icon={LeftToRightListBulletIcon}
            size={16}
            strokeWidth={1.5}
            className={'text-muted-foreground shrink-0'}
            aria-hidden
          />
          <span className={'truncate'}>{list.name}</span>
        </CardTitle>

        {list.description ? (
          <CardDescription className={'line-clamp-2'}>
            {list.description}
          </CardDescription>
        ) : null}
      </CardHeader>

      <CardContent className={'flex items-center justify-between gap-4'}>
        <Badge
          variant={'neutral'}
          className={'tabular-nums'}
          data-test={'list-card-count'}
        >
          <Trans
            i18nKey={'lists:practiceCount'}
            count={list.practiceCount}
            values={{ formatted: formatNumber(list.practiceCount) }}
          />
        </Badge>

        <span className={'text-muted-foreground text-xs'}>
          <Trans
            i18nKey={'lists:detail.updated'}
            values={{ date: formatDate(list.updatedAt) }}
          />
        </span>
      </CardContent>
    </Card>
  );
}
