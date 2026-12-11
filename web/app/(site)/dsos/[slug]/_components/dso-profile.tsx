import { notFound } from 'next/navigation';

import { Globe02Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import {
  formatCityProvince,
  formatNumber,
  provinceName,
  stripProtocol,
} from '~/lib/format';

import { DistributionBars } from '../../../_components/distribution-bars';
import { Field } from '../../../_components/provenance';
import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import { SITE_PAGE_TITLE_CLASS } from '../../../_components/site-page';
import { ExternalLink, TextLink } from '../../../_components/text-link';
import { loadDsoProfile } from '../_lib/server/dso-profile.loader';
import { DsoMembersTable } from './dso-members-table';

/**
 * A DSO's profile: the name and member count, its parent, the organization
 * fields, the geographic spread, its sub-brands and its member practices.
 * An unknown slug is the not-found page.
 */
export async function DsoProfile({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const profile = await loadDsoProfile(slug);

  if (!profile) notFound();

  const { dso, children, members, memberCount, spread } = profile;
  const verified = dso.last_verified_at;

  return (
    <div className={'flex flex-col gap-6'}>
      <header className={'flex flex-col gap-2'}>
        <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
          <h1 className={SITE_PAGE_TITLE_CLASS}>{dso.name}</h1>

          <Badge variant={'neutral'} className={'tabular-nums'}>
            <Trans
              i18nKey={'dsos:practiceCount'}
              count={memberCount}
              values={{ formatted: formatNumber(memberCount) }}
            />
          </Badge>
        </div>

        {dso.parent ? (
          <p className={'text-muted-foreground text-sm'}>
            <Trans i18nKey={'dsos:subBrandOf'} />{' '}
            {dso.parent.slug ? (
              <TextLink href={`/dsos/${dso.parent.slug}`}>
                {dso.parent.name}
              </TextLink>
            ) : (
              dso.parent.name
            )}
          </p>
        ) : null}
      </header>

      <div className={'grid gap-6 lg:grid-cols-2'}>
        <SectionCard title={<Trans i18nKey={'dsos:organization.title'} />}>
          <dl className={'grid gap-4 sm:grid-cols-2'}>
            <Field
              label={<Trans i18nKey={'dsos:organization.legalName'} />}
              value={dso.legal_name}
            />
            <Field
              label={<Trans i18nKey={'dsos:organization.ownershipModel'} />}
              value={dso.ownership_model}
              fallbackVerifiedAt={verified}
            />
            <Field
              label={<Trans i18nKey={'dsos:organization.headquarters'} />}
              value={formatCityProvince(
                dso.headquarters_city,
                dso.headquarters_state,
              )}
            />
            <Field
              label={<Trans i18nKey={'dsos:organization.founded'} />}
              value={dso.founded_year ? String(dso.founded_year) : null}
            />
            <Field
              label={<Trans i18nKey={'dsos:organization.website'} />}
              value={
                dso.website ? (
                  <ExternalLink href={dso.website}>
                    <HugeiconsIcon
                      icon={Globe02Icon}
                      size={14}
                      strokeWidth={2}
                      className={'shrink-0'}
                      aria-hidden
                    />
                    <span className={'break-all'}>
                      {stripProtocol(dso.website)}
                    </span>
                  </ExternalLink>
                ) : null
              }
              fallbackVerifiedAt={verified}
              className={'sm:col-span-2'}
            />
          </dl>
        </SectionCard>

        <SectionCard title={<Trans i18nKey={'dsos:spread.title'} />}>
          {spread.length === 0 ? (
            <SectionEmpty>
              <Trans i18nKey={'dsos:spread.empty'} />
            </SectionEmpty>
          ) : (
            <DistributionBars
              total={memberCount}
              rows={spread.map((row) => ({
                key: row.state ?? 'unknown',
                label: row.state ? (
                  provinceName(row.state)
                ) : (
                  <Trans i18nKey={'dsos:spread.unknownProvince'} />
                ),
                count: row.count,
              }))}
            />
          )}
        </SectionCard>
      </div>

      {children.length > 0 ? (
        <SectionCard title={<Trans i18nKey={'dsos:subBrands'} />}>
          <ul className={'flex flex-wrap gap-2'}>
            {children.map((child) => (
              <li key={child.id}>
                {child.slug ? (
                  <TextLink href={`/dsos/${child.slug}`} className={'text-sm'}>
                    {child.name}
                  </TextLink>
                ) : (
                  <span className={'text-sm'}>{child.name}</span>
                )}
              </li>
            ))}
          </ul>
        </SectionCard>
      ) : null}

      <SectionCard
        title={
          <Trans
            i18nKey={'dsos:members.title'}
            values={{ count: formatNumber(memberCount) }}
          />
        }
      >
        {members.length === 0 ? (
          <SectionEmpty>
            <Trans i18nKey={'dsos:members.empty'} />
          </SectionEmpty>
        ) : (
          <DsoMembersTable members={members} />
        )}
      </SectionCard>
    </div>
  );
}
