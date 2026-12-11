import { Badge } from '@kit/ui/badge';
import { Trans } from '@kit/ui/trans';

import { formatNumber, formatVerified, titleCase } from '~/lib/format';

import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** Growth signals, most recent first: the date, the kind and its headline. */
export function PracticeGrowthSignalsSection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  const signals = (practice.growth_signals ?? [])
    .slice()
    .sort((a, b) => (b.occurred_at ?? '').localeCompare(a.occurred_at ?? ''));

  return (
    <SectionCard
      title={
        <Trans
          i18nKey={'practice:growth.title'}
          values={{ count: formatNumber(signals.length) }}
        />
      }
    >
      {signals.length === 0 ? (
        <SectionEmpty>
          <Trans i18nKey={'practice:growth.empty'} />
        </SectionEmpty>
      ) : (
        <ul className={'flex flex-col gap-3'}>
          {signals.map((signal) => (
            <li key={signal.id} className={'flex gap-4 text-sm'}>
              <span
                className={'text-muted-foreground w-24 shrink-0 tabular-nums'}
              >
                {formatVerified(signal.occurred_at)}
              </span>

              <div className={'flex flex-wrap items-center gap-2'}>
                <Badge variant={'neutral'}>
                  {titleCase(signal.signal_type)}
                </Badge>
                {signal.title ?? signal.description}
              </div>
            </li>
          ))}
        </ul>
      )}
    </SectionCard>
  );
}
