import { Suspense } from 'react';

import { createI18nServerInstance } from '~/lib/i18n/i18n.server';
import { withI18n } from '~/lib/i18n/with-i18n';

import { SitePage } from '../../_components/site-page';
import { ListsGrid } from '../_components/lists-grid';
import { ListsGridSkeleton } from '../_components/lists-grid-skeleton';
import { ListsPageHeader } from '../_components/lists-page-header';
import { NewListButton } from '../_components/new-list-button';
import { requireListsUser } from '../_lib/server/lists.loader';

export const generateMetadata = async () => {
  const i18n = await createI18nServerInstance();

  return { title: i18n.t('lists:title') };
};

/**
 * Your lists, for a signed-in user (a visitor is sent to sign in and back
 * here). The title block paints at once; the list cards stream in.
 */
async function ListsPage() {
  await requireListsUser('/lists');

  return (
    <SitePage>
      <ListsPageHeader action={<NewListButton />} />

      <Suspense fallback={<ListsGridSkeleton />}>
        <ListsGrid />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(ListsPage);
