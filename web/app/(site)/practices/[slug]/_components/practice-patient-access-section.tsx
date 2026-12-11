import { Trans } from '@kit/ui/trans';

import { formatBool, titleCase } from '~/lib/format';

import { badgeList } from '../../../_components/badge-list';
import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import type { PracticeSectionProps } from './section-props';

/**
 * New patients, walk-ins, billing and insurance. Every yes / no here is a
 * nullable boolean: null is unknown and draws the empty mark, never "No".
 */
export function PracticePatientAccessSection({
  practice,
  provenance,
}: PracticeSectionProps) {
  const verified = practice.last_verified_at;

  return (
    <SectionCard title={<Trans i18nKey={'practice:patientAccess.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={
            <Trans i18nKey={'practice:patientAccess.acceptingNewPatients'} />
          }
          value={formatBool(practice.accepting_new_patients)}
          provenance={provenance.get('accepting_new_patients')}
          fallbackVerifiedAt={
            practice.accepting_new_patients_verified_at ?? verified
          }
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.acceptsWalkIns'} />}
          value={formatBool(practice.accepts_walk_ins)}
          provenance={provenance.get('accepts_walk_ins')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.directBilling'} />}
          value={formatBool(practice.direct_billing)}
          provenance={provenance.get('direct_billing')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.cdcpParticipating'} />}
          value={formatBool(practice.cdcp_participating)}
          provenance={provenance.get('cdcp_participating')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.feeGuideAligned'} />}
          value={formatBool(practice.fee_guide_aligned)}
          provenance={provenance.get('fee_guide_aligned')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.publishedPricing'} />}
          value={formatBool(practice.published_pricing)}
          provenance={provenance.get('published_pricing')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:patientAccess.insurancePlans'} />}
          value={badgeList(practice.insurance_plans, titleCase)}
          className={'sm:col-span-2'}
        />
      </dl>
    </SectionCard>
  );
}
