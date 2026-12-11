import Link from 'next/link';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';

import { SectionEmpty } from '../../_components/section-card';
import {
  FEED_PAGE_SIZE,
  parseRecentChangesParams,
  recentChangesHref,
} from '../_lib/recent-changes';
import { loadRecentChanges } from '../_lib/server/recent-changes.loader';
import { RecentChangesDays } from './recent-changes-days';
import { RecentChangesFilter } from './recent-changes-filter';
import { RecentChangesFrame } from './recent-changes-frame';

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * "What is new since I last looked": practice events newest first, in
 * days, a bulk load as one row, narrowed by the kind-of-change chips
 * (`?changes=`) and lengthened by Show More (`?changes_rows=`).
 */
export async function RecentChanges({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  const params = parseRecentChangesParams(await searchParams);

  const [feed, i18n] = await Promise.all([
    loadRecentChanges(params.filter, params.rows),
    createI18nServerInstance(),
  ]);

  return (
    <RecentChangesFrame
      filter={
        <RecentChangesFilter
          value={params.filter}
          label={i18n.t('site:overview.changes.filters.label')}
        />
      }
    >
      {feed.rows.length === 0 ? (
        <SectionEmpty>
          <Trans
            i18nKey={
              params.filter === 'all'
                ? 'site:overview.changes.empty'
                : 'site:overview.changes.emptyFiltered'
            }
          />
        </SectionEmpty>
      ) : (
        <div className={'flex flex-col gap-4'}>
          <RecentChangesDays rows={feed.rows} readAt={feed.readAt} />

          {feed.hasMore ? (
            <div className={'flex justify-center'}>
              <Button asChild variant={'outline'}>
                <Link
                  href={recentChangesHref({
                    filter: params.filter,
                    rows: params.rows + FEED_PAGE_SIZE,
                  })}
                  scroll={false}
                  data-test={'recent-changes-show-more'}
                >
                  <Trans i18nKey={'site:overview.changes.showMore'} />
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      )}
    </RecentChangesFrame>
  );
}
