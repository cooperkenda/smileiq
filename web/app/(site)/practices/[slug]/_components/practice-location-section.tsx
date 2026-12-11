import { Location01Icon } from '@hugeicons-pro/core-stroke-standard';

import { Trans } from '@kit/ui/trans';

import { formatBool, provinceName, titleCase } from '~/lib/format';

import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import { ExternalLink } from '../../../_components/text-link';
import { practiceMapsUrl } from '../_lib/maps-url';
import type { PracticeSectionProps } from './section-props';
import { ValueIcon } from './value-with-icon';

/** The address, access details and the Google Maps link. */
export function PracticeLocationSection({
  practice,
  provenance,
}: PracticeSectionProps) {
  const verified = practice.last_verified_at;
  const mapsUrl = practiceMapsUrl(practice);

  return (
    <SectionCard title={<Trans i18nKey={'practice:location.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:location.address'} />}
          value={[practice.address_line1, practice.address_line2]
            .filter(Boolean)
            .join(', ')}
          provenance={provenance.get('address_line1')}
          fallbackVerifiedAt={verified}
          className={'sm:col-span-2'}
        />
        <Field
          label={<Trans i18nKey={'practice:location.city'} />}
          value={practice.city}
        />
        <Field
          label={<Trans i18nKey={'practice:location.province'} />}
          value={provinceName(practice.state)}
        />
        <Field
          label={<Trans i18nKey={'practice:location.postalCode'} />}
          value={practice.postal_code}
        />
        <Field
          label={<Trans i18nKey={'practice:location.country'} />}
          value={practice.country}
        />
        <Field
          label={<Trans i18nKey={'practice:location.parking'} />}
          value={
            practice.parking_type ? titleCase(practice.parking_type) : null
          }
          provenance={provenance.get('parking_type')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:location.transitAccessible'} />}
          value={formatBool(practice.transit_accessible)}
          provenance={provenance.get('transit_accessible')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:location.wheelchairAccessible'} />}
          value={formatBool(practice.wheelchair_accessible)}
          provenance={provenance.get('wheelchair_accessible')}
          fallbackVerifiedAt={verified}
        />
      </dl>

      {mapsUrl ? (
        <ExternalLink
          href={mapsUrl}
          showIcon
          className={'mt-4 text-sm'}
          data-test={'practice-map-link'}
        >
          <ValueIcon icon={Location01Icon} />
          <Trans i18nKey={'practice:location.viewOnMap'} />
        </ExternalLink>
      ) : null}
    </SectionCard>
  );
}
