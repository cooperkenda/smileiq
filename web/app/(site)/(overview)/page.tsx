import { Suspense } from 'react';

import { Trans } from '@kit/ui/trans';

import { withI18n } from '~/lib/i18n/with-i18n';

import { SitePage, SitePageTitle } from '../_components/site-page';
import { OverviewStats } from './_components/overview-stats';
import { OverviewStatsSkeleton } from './_components/overview-stats-skeleton';
import { RecentChanges } from './_components/recent-changes';
import { RecentChangesSkeleton } from './_components/recent-changes-skeleton';

type SearchParams = Record<string, string | string[] | undefined>;

/**
 * The overview: the title block paints at once; the counts, the coverage by
 * province and the PMS distribution stream in behind a skeleton, and the
 * recent changes feed behind its own.
 */
function OverviewPage({
  searchParams,
}: {
  searchParams: Promise<SearchParams>;
}) {
  return (
    <SitePage className={'gap-8'}>
      <SitePageTitle
        title={<Trans i18nKey={'site:overview.title'} />}
        description={<Trans i18nKey={'site:overview.description'} />}
      />

      <Suspense fallback={<OverviewStatsSkeleton />}>
        <OverviewStats />
      </Suspense>

      <Suspense fallback={<RecentChangesSkeleton />}>
        <RecentChanges searchParams={searchParams} />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(OverviewPage);
