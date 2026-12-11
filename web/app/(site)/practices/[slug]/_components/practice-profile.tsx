import { notFound } from 'next/navigation';

import { loadProvenance } from '../../../_lib/server/provenance.loader';
import { loadPracticeBySlug } from '../_lib/server/practice-profile.loader';
import { PracticeContactSection } from './practice-contact-section';
import { PracticeDataQualitySection } from './practice-data-quality-section';
import { PracticeDetailsSection } from './practice-details-section';
import { PracticeGrowthSignalsSection } from './practice-growth-signals-section';
import { PracticeHeader } from './practice-header';
import { PracticeHoursSection } from './practice-hours-section';
import { PracticeLocationSection } from './practice-location-section';
import { PracticeOwnershipSection } from './practice-ownership-section';
import { PracticePatientAccessSection } from './practice-patient-access-section';
import { PracticeProvidersSection } from './practice-providers-section';
import { PracticeReviewsSection } from './practice-reviews-section';
import { PracticeTechnologySection } from './practice-technology-section';
import { PracticeWebPresenceSection } from './practice-web-presence-section';

export const PRACTICE_SECTION_GRID_CLASS = 'grid gap-6 lg:grid-cols-2';

/**
 * A practice's whole profile. One wave: the practice by slug, and its field
 * provenance chained off the same request-cached read (provenance is keyed
 * by the practice's id, which only the slug lookup knows). An unknown slug
 * is the not-found page.
 */
export async function PracticeProfile({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const practicePromise = loadPracticeBySlug(slug);

  const [practice, provenance] = await Promise.all([
    practicePromise,
    practicePromise.then((found) =>
      found ? loadProvenance('practices', found.id) : null,
    ),
  ]);

  if (!practice || !provenance) notFound();

  return (
    <div className={'flex flex-col gap-6'}>
      <PracticeHeader practice={practice} />

      <div className={PRACTICE_SECTION_GRID_CLASS}>
        <PracticeContactSection practice={practice} provenance={provenance} />
        <PracticeLocationSection practice={practice} provenance={provenance} />
        <PracticePatientAccessSection
          practice={practice}
          provenance={provenance}
        />
        <PracticeHoursSection practice={practice} />
        <PracticeOwnershipSection practice={practice} provenance={provenance} />
        <PracticeDetailsSection practice={practice} />
        <PracticeWebPresenceSection
          practice={practice}
          provenance={provenance}
        />
        <PracticeDataQualitySection practice={practice} />
      </div>

      <PracticeReviewsSection practice={practice} />
      <PracticeProvidersSection practice={practice} />
      <PracticeTechnologySection practice={practice} />
      <PracticeGrowthSignalsSection practice={practice} />
    </div>
  );
}
