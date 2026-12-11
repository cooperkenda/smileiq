import { GlobalLoader } from '@kit/ui/global-loader';
import { Trans } from '@kit/ui/trans';

import { BackLink } from '../../_components/back-link';
import { SitePage } from '../../_components/site-page';
import { PracticeProfileSkeleton } from './_components/practice-profile-skeleton';

export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <SitePage>
        <BackLink href={'/practices'}>
          <Trans i18nKey={'practice:back'} />
        </BackLink>

        <PracticeProfileSkeleton />
      </SitePage>
    </>
  );
}
