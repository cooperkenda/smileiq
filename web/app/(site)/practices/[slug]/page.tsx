import { Suspense } from 'react';

import { notFound } from 'next/navigation';

import { Trans } from '@kit/ui/trans';

import { withI18n } from '~/lib/i18n/with-i18n';

import { BackLink } from '../../_components/back-link';
import { SitePage } from '../../_components/site-page';
import { PracticeProfile } from './_components/practice-profile';
import { PracticeProfileSkeleton } from './_components/practice-profile-skeleton';
import { loadPracticeBySlug } from './_lib/server/practice-profile.loader';

interface PracticeProfilePageProps {
  params: Promise<{ slug: string }>;
}

/**
 * The title is the practice's name (the loader is request-cached, so the page
 * body shares this read). An unknown slug takes the not-found page's title
 * and its `noindex`.
 */
export const generateMetadata = async ({
  params,
}: PracticeProfilePageProps) => {
  const { slug } = await params;
  const practice = await loadPracticeBySlug(slug);

  if (!practice) notFound();

  return { title: practice.name };
};

/** The back link paints at once; the profile streams in behind a skeleton. */
function PracticeProfilePage({ params }: PracticeProfilePageProps) {
  return (
    <SitePage>
      <BackLink href={'/practices'}>
        <Trans i18nKey={'practice:back'} />
      </BackLink>

      <Suspense fallback={<PracticeProfileSkeleton />}>
        <PracticeProfile params={params} />
      </Suspense>
    </SitePage>
  );
}

export default withI18n(PracticeProfilePage);
