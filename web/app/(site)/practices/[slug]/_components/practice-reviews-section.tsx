import { StarIcon } from '@hugeicons-pro/core-stroke-standard';

import { Trans } from '@kit/ui/trans';

import { formatDate, formatNumber, titleCase } from '~/lib/format';

import { EmptyValue } from '../../../_components/provenance';
import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import {
  SiteTable,
  SiteTableCell,
  SiteTableHead,
  SiteTableRow,
} from '../../../_components/site-table';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';
import { ValueWithIcon } from './value-with-icon';

/** A date cell: the date, or the empty mark. */
function DateValue({ value }: { value: string | null }) {
  return value ? formatDate(value) : <EmptyValue />;
}

/** Review snapshots per platform, newest capture first. */
export function PracticeReviewsSection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  const snapshots = (practice.review_snapshots ?? [])
    .slice()
    .sort((a, b) => b.captured_at.localeCompare(a.captured_at));

  return (
    <SectionCard
      title={
        <Trans
          i18nKey={'practice:reviews.title'}
          values={{ count: formatNumber(snapshots.length) }}
        />
      }
    >
      {snapshots.length === 0 ? (
        <SectionEmpty>
          <Trans i18nKey={'practice:reviews.empty'} />
        </SectionEmpty>
      ) : (
        <SiteTable
          head={
            <>
              <SiteTableHead>
                <Trans i18nKey={'practice:reviews.platform'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:reviews.rating'} />
              </SiteTableHead>
              <SiteTableHead className={'text-right'}>
                <Trans i18nKey={'practice:reviews.reviews'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:reviews.firstReview'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:reviews.mostRecent'} />
              </SiteTableHead>
              <SiteTableHead>
                <Trans i18nKey={'practice:reviews.captured'} />
              </SiteTableHead>
            </>
          }
        >
          {snapshots.map((snapshot) => (
            <SiteTableRow key={snapshot.id}>
              <SiteTableCell className={'font-medium whitespace-nowrap'}>
                {titleCase(snapshot.platform)}
              </SiteTableCell>
              <SiteTableCell className={'tabular-nums'}>
                {snapshot.rating != null ? (
                  <ValueWithIcon icon={StarIcon}>
                    {snapshot.rating.toFixed(1)}
                  </ValueWithIcon>
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell className={'text-right tabular-nums'}>
                {snapshot.review_count != null ? (
                  formatNumber(snapshot.review_count)
                ) : (
                  <EmptyValue />
                )}
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap tabular-nums'}>
                <DateValue value={snapshot.first_review_at} />
              </SiteTableCell>
              <SiteTableCell className={'whitespace-nowrap tabular-nums'}>
                <DateValue value={snapshot.most_recent_review_at} />
              </SiteTableCell>
              <SiteTableCell
                className={
                  'text-muted-foreground whitespace-nowrap tabular-nums'
                }
              >
                <DateValue value={snapshot.captured_at} />
              </SiteTableCell>
            </SiteTableRow>
          ))}
        </SiteTable>
      )}
    </SectionCard>
  );
}
