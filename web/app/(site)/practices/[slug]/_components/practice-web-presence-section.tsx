import { Trans } from '@kit/ui/trans';

import { formatDate } from '~/lib/format';

import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import type { PracticeSectionProps } from './section-props';

/** The domain with its registration and expiry dates. */
export function PracticeWebPresenceSection({
  practice,
  provenance,
}: PracticeSectionProps) {
  return (
    <SectionCard title={<Trans i18nKey={'practice:webPresence.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:webPresence.domain'} />}
          value={practice.domain}
          provenance={provenance.get('domain')}
          fallbackVerifiedAt={practice.last_verified_at}
        />
        <Field
          label={<Trans i18nKey={'practice:webPresence.domainRegistered'} />}
          value={
            practice.domain_created_at
              ? formatDate(practice.domain_created_at)
              : null
          }
        />
        <Field
          label={<Trans i18nKey={'practice:webPresence.domainExpires'} />}
          value={
            practice.domain_expires_at
              ? formatDate(practice.domain_expires_at)
              : null
          }
        />
      </dl>
    </SectionCard>
  );
}
