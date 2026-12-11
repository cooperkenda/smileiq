import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { Trans } from '@kit/ui/trans';

import { withI18n } from '~/lib/i18n/with-i18n';

import { BackLink } from '../../_components/back-link';
import { SitePage } from '../../_components/site-page';
import { ListDetail } from '../_components/list-detail';
import { ListDetailSkeleton } from '../_components/list-detail-skeleton';
import { loadList, requireListsUser } from '../_lib/server/lists.loader';

interface ListPageProps {
  params: Promise<{ id: string }>;
}

/**
 * The title is the list's name (the loader is request-cached, so the body
 * shares this read). A visitor is sent to sign in first; a list that is not
 * the user's takes the not-found page's title.
 */
export const generateMetadata = async ({ params }: ListPageProps) => {
  const { id } = await params;

  await requireListsUser(`/lists/${encodeURIComponent(id)}`);

  const list = await loadList(id);

  if (!list) notFound();

  return { title: list.name };
};

/** The back link paints at once; the list streams in behind a skeleton. */
function ListPage({ params }: ListPageProps) {
  return (
    <SitePage>
      <BackLink href={'/lists'}>
        <Trans i18nKey={'lists:back'} />
      </BackLink>

      <Suspense fallback={<ListDetailSkeleton />}>
        <ListDetail params={params} />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(ListPage);
