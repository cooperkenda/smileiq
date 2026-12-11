import { GlobalLoader } from '@kit/ui/global-loader';
import { Trans } from '@kit/ui/trans';

import { SitePage, SitePageTitle } from '../../_components/site-page';
import { DsoListSkeleton } from '../_components/dso-list-skeleton';

export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <SitePage>
        <SitePageTitle
          title={<Trans i18nKey={'dsos:title'} />}
          description={<Trans i18nKey={'dsos:description'} />}
        />

        <DsoListSkeleton />
      </SitePage>
    </>
  );
}
