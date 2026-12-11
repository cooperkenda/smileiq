import {
  Calendar03Icon,
  Call02Icon,
  Globe02Icon,
  Mail01Icon,
  PrinterIcon,
} from '@hugeicons-pro/core-stroke-standard';

import { Trans } from '@kit/ui/trans';

import { stripProtocol } from '~/lib/format';

import { badgeList } from '../../../_components/badge-list';
import { Field } from '../../../_components/provenance';
import { SectionCard } from '../../../_components/section-card';
import { ExternalLink, TEXT_LINK_CLASS } from '../../../_components/text-link';
import type { PracticeSectionProps } from './section-props';
import { ValueIcon, ValueWithIcon } from './value-with-icon';

/** Website, booking link, phone, fax, email and languages. */
export function PracticeContactSection({
  practice,
  provenance,
}: PracticeSectionProps) {
  const verified = practice.last_verified_at;

  return (
    <SectionCard title={<Trans i18nKey={'practice:contact.title'} />}>
      <dl className={'grid gap-4 sm:grid-cols-2'}>
        <Field
          label={<Trans i18nKey={'practice:contact.website'} />}
          value={
            practice.website ? (
              <ExternalLink href={practice.website}>
                <ValueIcon icon={Globe02Icon} />
                <span className={'break-all'}>
                  {stripProtocol(practice.website)}
                </span>
              </ExternalLink>
            ) : null
          }
          provenance={provenance.get('website')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:contact.booking'} />}
          value={
            practice.booking_url ? (
              <ExternalLink href={practice.booking_url} showIcon>
                <ValueIcon icon={Calendar03Icon} />
                <Trans i18nKey={'practice:contact.bookOnline'} />
              </ExternalLink>
            ) : null
          }
          provenance={provenance.get('booking_url')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:contact.phone'} />}
          value={
            practice.phone ? (
              <ValueWithIcon icon={Call02Icon}>{practice.phone}</ValueWithIcon>
            ) : null
          }
          provenance={provenance.get('phone')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:contact.fax'} />}
          value={
            practice.fax ? (
              <ValueWithIcon icon={PrinterIcon}>{practice.fax}</ValueWithIcon>
            ) : null
          }
          provenance={provenance.get('fax')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:contact.email'} />}
          value={
            practice.email ? (
              <a href={`mailto:${practice.email}`} className={TEXT_LINK_CLASS}>
                <ValueIcon icon={Mail01Icon} />
                <span className={'break-all'}>{practice.email}</span>
              </a>
            ) : null
          }
          provenance={provenance.get('email')}
          fallbackVerifiedAt={verified}
        />
        <Field
          label={<Trans i18nKey={'practice:contact.languages'} />}
          value={badgeList(practice.languages, (language) =>
            language.toUpperCase(),
          )}
          provenance={provenance.get('languages')}
          fallbackVerifiedAt={verified}
        />
      </dl>
    </SectionCard>
  );
}
