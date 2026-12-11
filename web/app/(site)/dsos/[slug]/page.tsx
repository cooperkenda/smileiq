import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { Trans } from '@kit/ui/trans';

import { withI18n } from '~/lib/i18n/with-i18n';

import { BackLink } from '../../_components/back-link';
import { SitePage } from '../../_components/site-page';
import { DsoProfile } from './_components/dso-profile';
import { DsoProfileSkeleton } from './_components/dso-profile-skeleton';
import { loadDsoProfile } from './_lib/server/dso-profile.loader';

interface DsoProfilePageProps {
  params: Promise<{ slug: string }>;
}

/**
 * The title is the DSO's name (the loader is request-cached, so the page
 * body shares this read). An unknown slug takes the not-found page's title
 * and its `noindex`.
 */
export const generateMetadata = async ({ params }: DsoProfilePageProps) => {
  const { slug } = await params;
  const profile = await loadDsoProfile(slug);

  if (!profile) notFound();

  return { title: profile.dso.name };
};

/** The back link paints at once; the profile streams in behind a skeleton. */
function DsoProfilePage({ params }: DsoProfilePageProps) {
  return (
    <SitePage>
      <BackLink href={'/dsos'}>
        <Trans i18nKey={'dsos:back'} />
      </BackLink>

      <Suspense fallback={<DsoProfileSkeleton />}>
        <DsoProfile params={params} />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(DsoProfilePage);
