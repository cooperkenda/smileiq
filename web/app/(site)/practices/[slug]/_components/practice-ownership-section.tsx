import { HierarchySquare01Icon } from '@hugeicons-pro/core-stroke-standard';

import { Trans } from '@kit/ui/trans';

import { OwnershipLabel } from '../../../_components/ownership-label';
import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import { TextLink } from '../../../_components/text-link';
import type { PracticeSectionProps } from './section-props';
import { ValueIcon } from './value-with-icon';

/** Ownership type, the owner and the DSO (a link to its profile). */
export function PracticeOwnershipSection({
  practice,
  provenance,
}: PracticeSectionProps) {
  const verified = practice.last_verified_at;
  const dso = practice.dso;

  return (
    <SectionCard title={<Trans i18nKey={'practice:ownership.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:ownership.type'} />}
          value={<OwnershipLabel type={practice.ownership_type} />}
          provenance={provenance.get('ownership_type')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:ownership.owner'} />}
          value={practice.owner?.name}
        />
        <Field
          label={<Trans i18nKey={'practice:ownership.dso'} />}
          value={
            dso ? (
              dso.slug ? (
                <TextLink
                  href={`/dsos/${dso.slug}`}
                  data-test={'practice-dso-link'}
                >
                  <ValueIcon icon={HierarchySquare01Icon} />
                  {dso.name}
                </TextLink>
              ) : (
                dso.name
              )
            ) : null
          }
          provenance={provenance.get('dso_id')}
          fallbackVerifiedAt={verified}
          className={'sm:col-span-2'}
        />
      </dl>
    </SectionCard>
  );
}
