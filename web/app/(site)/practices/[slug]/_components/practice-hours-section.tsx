import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { formatBool } from '~/lib/format';

import { Field } from '../../../_components/provenance';
import { SectionCard, SectionEmpty } from '../../../_components/section-card';
import { parsePracticeHours } from '../_lib/practice-hours';
import type { PracticeProfile } from '../_lib/server/practice-profile.loader';

/** The weekly hours grid, then weekly hours and evening / weekend opening. */
export function PracticeHoursSection({
  practice,
}: {
  practice: PracticeProfile;
}) {
  return (
    <SectionCard title={<Trans i18nKey={'practice:hours.title'} />}>
      <HoursGrid hours={practice.hours} />

      <dl className={'mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4'}>
        <Field
          label={<Trans i18nKey={'practice:hours.weeklyHours'} />}
          value={
            practice.weekly_open_hours != null ? (
              <span className={'tabular-nums'}>
                <Trans
                  i18nKey={'practice:hours.weeklyHoursValue'}
                  values={{ hours: practice.weekly_open_hours }}
                />
              </span>
            ) : null
          }
        />
        <Field
          label={<Trans i18nKey={'practice:hours.evenings'} />}
          value={formatBool(practice.open_evenings)}
        />
        <Field
          label={<Trans i18nKey={'practice:hours.saturdays'} />}
          value={formatBool(practice.open_saturdays)}
        />
        <Field
          label={<Trans i18nKey={'practice:hours.sundays'} />}
          value={formatBool(practice.open_sundays)}
        />
      </dl>
    </SectionCard>
  );
}

/** One row per day; a day with no ranges reads "Closed". */
function HoursGrid({ hours }: { hours: unknown }) {
  const week = parsePracticeHours(hours);

  if (!week) {
    return (
      <SectionEmpty>
        <Trans i18nKey={'practice:hours.empty'} />
      </SectionEmpty>
    );
  }

  return (
    <dl className={'grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm'}>
      {week.map(({ day, ranges }) => (
        <div key={day} className={'contents'}>
          <dt className={'text-muted-foreground'}>
            <Trans i18nKey={`practice:hours.days.${day}`} />
          </dt>

          <dd
            className={cn(
              'tabular-nums',
              ranges.length === 0 && 'text-muted-foreground',
            )}
          >
            {ranges.length === 0 ? (
              <Trans i18nKey={'practice:hours.closed'} />
            ) : (
              ranges.map(([open, close], index) => (
                <span key={`${open}-${close}-${index}`}>
                  {index > 0 ? ', ' : null}
                  <Trans
                    i18nKey={'practice:hours.range'}
                    values={{ open, close }}
                  />
                </span>
              ))
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
