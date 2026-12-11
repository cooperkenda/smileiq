import { GlobalLoader } from '@kit/ui/global-loader';
import { Trans } from '@kit/ui/trans';

import { SitePage, SitePageTitle } from '../_components/site-page';
import { OverviewStatsSkeleton } from './_components/overview-stats-skeleton';
import { RecentChangesSkeleton } from './_components/recent-changes-skeleton';

/**
 * The overview's shell: its real title block over the stats and recent
 * changes skeletons.
 */
export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <SitePage className={'gap-8'}>
        <SitePageTitle
          title={<Trans i18nKey={'site:overview.title'} />}
          description={<Trans i18nKey={'site:overview.description'} />}
        />

        <OverviewStatsSkeleton />

        <RecentChangesSkeleton />
      </SitePage>
    </>
  );
}
