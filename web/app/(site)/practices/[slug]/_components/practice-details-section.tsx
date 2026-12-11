import { Trans } from '@kit/ui/trans';

import { formatNumber, titleCase } from '~/lib/format';

import { badgeList } from '../../../_components/badge-list';
import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** A count as a tabular number, or null (the empty mark) when not known. */
function count(value: number | null): React.ReactNode {
  return value != null ? (
    <span className={'tabular-nums'}>{formatNumber(value)}</span>
  ) : null;
}

/** Practice type, opening year, headcounts, NPI, specialties and services. */
export function PracticeDetailsSection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  return (
    <SectionCard title={<Trans i18nKey={'practice:details.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:details.type'} />}
          value={titleCase(practice.practice_type)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.opened'} />}
          value={
            practice.opened_year ? (
              <span className={'tabular-nums'}>{practice.opened_year}</span>
            ) : null
          }
        />
        <Field
          label={<Trans i18nKey={'practice:details.operatories'} />}
          value={count(practice.operatory_count)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.staff'} />}
          value={count(practice.staff_count)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.dentists'} />}
          value={count(practice.provider_count_dentists)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.hygienists'} />}
          value={count(practice.provider_count_hygienists)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.assistants'} />}
          value={count(practice.provider_count_assistants)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.adminStaff'} />}
          value={count(practice.provider_count_admin)}
        />
        <Field
          label={<Trans i18nKey={'practice:details.npi'} />}
          value={practice.npi}
        />
        <Field
          label={<Trans i18nKey={'practice:details.specialties'} />}
          value={badgeList(practice.specialties, titleCase)}
          className={'sm:col-span-2'}
        />
        <Field
          label={<Trans i18nKey={'practice:details.services'} />}
          value={badgeList(practice.services, titleCase)}
          className={'sm:col-span-2'}
        />
      </dl>
    </SectionCard>
  );
}
