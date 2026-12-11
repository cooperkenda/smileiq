import { Suspense } from 'react';

import { Trans } from '@kit/ui/trans';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { SitePage, SitePageTitle } from '../../_components/site-page';
import { DsoList } from '../_components/dso-list';
import { DsoListSkeleton } from '../_components/dso-list-skeleton';

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return { title: i18n.t('dsos:title') };
};

/** Every DSO: the title block paints at once, the cards stream in. */
function DsosPage() {
  return (
    <SitePage>
      <SitePageTitle
        title={<Trans i18nKey={'dsos:title'} />}
        description={<Trans i18nKey={'dsos:description'} />}
      />

      <Suspense fallback={<DsoListSkeleton />}>
        <DsoList />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(DsosPage);
