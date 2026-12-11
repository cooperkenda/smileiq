import { GlobalLoader } from '@kit/ui/global-loader';
import { Trans } from '@kit/ui/trans';

import { BackLink } from '../../_components/back-link';
import { SitePage } from '../../_components/site-page';
import { DsoProfileSkeleton } from './_components/dso-profile-skeleton';

export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <SitePage>
        <BackLink href={'/dsos'}>
          <Trans i18nKey={'dsos:back'} />
        </BackLink>

        <DsoProfileSkeleton />
      </SitePage>
    </>
  );
}
