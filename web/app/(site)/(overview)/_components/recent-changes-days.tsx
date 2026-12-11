'use client';

import { useSyncExternalStore } from 'react';

import { Trans } from '@kit/ui/trans';

import { dayLabel } from '../_lib/recent-change-labels';
import {
  FEED_TIME_ZONE,
  type FeedRow,
  groupRowsByDay,
} from '../_lib/recent-changes';
import { RecentChangeRow } from './recent-change-row';

const noop = () => () => undefined;

function viewerTimeZone(): string {
  return Intl.DateTimeFormat().resolvedOptions().timeZone || FEED_TIME_ZONE;
}

/**
 * The feed's rows under their day headings, in the viewer's own time zone.
 * The server and the hydration pass use the feed's fixed zone (the server
 * cannot know the viewer's); the browser then re-reads the days in its own
 * zone, without an effect (DESIGN §9).
 */
export function RecentChangesDays({
  rows,
  readAt,
}: {
  rows: FeedRow[];
  /** When the server read the events: "now" for the relative times. */
  readAt: string;
}) {
  const timeZone = useSyncExternalStore(
    noop,
    viewerTimeZone,
    () => FEED_TIME_ZONE,
  );

  const now = new Date(readAt);
  const days = groupRowsByDay(rows, timeZone);

  return days.map((day) => {
    const label = dayLabel(day.day, now, timeZone);

    return (
      <section key={day.day} aria-labelledby={`changes-${day.day}`}>
        <h3
          id={`changes-${day.day}`}
          className={'text-muted-foreground text-xs font-medium'}
        >
          {'key' in label ? (
            <Trans i18nKey={`site:overview.changes.${label.key}`} />
          ) : (
            label.text
          )}
        </h3>

        <ul className={'divide-y'}>
          {day.rows.map((row) => (
            <RecentChangeRow
              key={row.key}
              row={row}
              now={now}
              timeZone={timeZone}
            />
          ))}
        </ul>
      </section>
    );
  });
}
