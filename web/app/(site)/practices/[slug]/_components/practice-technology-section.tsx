import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { formatDate, formatNumber, titleCase } from '~/lib/format';

import { ConfidenceBadge } from '../../../_components/confidence-badge';
import { EmptyValue } from '../../../_components/provenance';
import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import {
  SiteTable,
  SiteTableCell,
  SiteTableHead,
  SiteTableRow,
} from '../../../_components/site-table';
import { ExternalLink } from '../../../_components/text-link';
import { toConfidenceLevel } from '../../../_lib/provenance';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/**
 * The detected technology stack: each technology with its category, how it
 * was detected, the confidence, the last detection date and the evidence.
 */
export function PracticeTechnologySection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  const technologies = practice.practice_technologies ?? [];

  return (
    <SectionCard
      title={
        <Trans
          i18nKey={'practice:technology.title'}
          values={{ count: formatNumber(technologies.length) }}
        />
      }
    >
      {technologies.length === 0 ? (
        <SectionEmpty>
          <Trans
            i18nKey={'practice:technology.empty'}
            components={{ code: <code className={'text-xs'} /> }}
          />
        </SectionEmpty>
      ) : (
        <SiteTable
          head={
            <>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.technology'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.category'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.deployment'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.detectedVia'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.confidence'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.lastDetected'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:technology.evidence'} />
              </SiteTableHead>
            </>
          }
        >
          {technologies.map((entry, index) => (
            <SiteTableRow key={index} data-test={'practice-technology-row'}>
              <SiteTableCell className={'min-w-56 font-medium'}>
                <span className={'flex flex-wrap items-center gap-2'}>
                  <span>
                    {entry.technology?.name ?? (
                      <Trans i18nKey={'practice:technology.unknown'} />
                    )}

                    {entry.technology?.vendor ? (
                      <span className={'text-muted-foreground font-normal'}>
                        {' '}
                        · {entry.technology.vendor}
                      </span>
                    ) : null}
                  </span>

                  {entry.is_current ? null : (
                    <Badge variant={'neutral'} className={'font-normal'}>
                      <Trans i18nKey={'practice:technology.former'} />
                    </Badge>
                  )}
                </span>
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap'}>
                {entry.technology?.category ? (
                  <Trans
                    i18nKey={`practice:technology.categories.${entry.technology.category}`}
                    defaults={titleCase(entry.technology.category)}
                  />
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap'}>
                {entry.deployment ? (
                  titleCase(entry.deployment)
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap'}>
                {entry.detected_via ? (
                  titleCase(entry.detected_via)
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell>
                <ConfidenceBadge level={toConfidenceLevel(entry.confidence)} />
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap tabular-nums'}>
                {entry.last_detected_at ? (
                  formatDate(entry.last_detected_at)
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap'}>
                {entry.evidence_url ? (
                  <ExternalLink href={entry.evidence_url} showIcon>
                    <Trans i18nKey={'practice:technology.source'} />
                  </ExternalLink>
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
            </SiteTableRow>
          ))}
        </SiteTable>
      )}
    </SectionCard>
  );
}
