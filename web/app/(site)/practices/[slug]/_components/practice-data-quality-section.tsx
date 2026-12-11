import { Trans } from '@kit/ui/trans';

import { formatDate } from '~/lib/format';

import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** Record completeness, the normalized address and the freshness dates. */
export function PracticeDataQualitySection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  return (
    <SectionCard title={<Trans i18nKey={'practice:quality.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:quality.completeness'} />}
          value={
            practice.record_completeness_score != null ? (
              <span className={'tabular-nums'}>
                {Math.round(practice.record_completeness_score * 100)}%
              </span>
            ) : null
          }
        />
        <Field
          label={<Trans i18nKey={'practice:quality.normalizedAddress'} />}
          value={practice.address_normalized}
        />
        <Field
          label={<Trans i18nKey={'practice:quality.lastCrawled'} />}
          value={
            practice.last_crawled_at
              ? formatDate(practice.last_crawled_at)
              : null
          }
        />
        <Field
          label={<Trans i18nKey={'practice:quality.lastVerified'} />}
          value={
            practice.last_verified_at
              ? formatDate(practice.last_verified_at)
              : null
          }
        />
      </dl>
    </SectionCard>
  );
}
