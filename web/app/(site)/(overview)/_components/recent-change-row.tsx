import {
  Building03Icon,
  HierarchySquare01Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Trans } from '@kit/ui/trans';

import { formatCityProvince, formatNumber, provinceName } from '~/lib/format';

import { PracticeFavicon } from '../../_components/practice-favicon';
import { TextLink } from '../../_components/text-link';
import {
  bulkHref,
  describeBulk,
  describeEvent,
  eventTimeLabel,
  practiceHref,
  sourceLabel,
} from '../_lib/recent-change-labels';
import type {
  BulkFeedRow,
  EventFeedRow,
  FeedRow,
} from '../_lib/recent-changes';

/** Provinces named in a bulk row before "and N more". */
const MAX_NAMED_REGIONS = 3;

/** One row of the feed, by kind. */
export function RecentChangeRow({ row, ...time }: { row: FeedRow } & RowTime) {
  switch (row.kind) {
    case 'event':
      return <EventRow row={row} {...time} />;
    case 'bulk':
      return <BulkRow row={row} {...time} />;
  }
}

/** The clock and zone a row's time is told in. */
interface RowTime {
  now: Date;
  timeZone: string;
}

/**
 * One change to one practice: its favicon and name (linking to its
 * profile), what changed, where it is, and when.
 */
function EventRow({ row, ...time }: { row: EventFeedRow } & RowTime) {
  const { practice } = row.event;
  const href = practiceHref(practice);
  const change = describeEvent(row.event);
  const place = formatCityProvince(practice.city, practice.state);

  return (
    <RowFrame
      glyph={<PracticeFavicon domain={practice.domain} size={24} />}
      title={
        href ? (
          <TextLink href={href} className={'text-foreground'}>
            {practice.name}
          </TextLink>
        ) : (
          <span className={'font-medium'}>{practice.name}</span>
        )
      }
      detail={
        <>
          <span>
            <Trans
              i18nKey={`site:overview.changes.${change.key}`}
              values={change.values}
            />
          </span>

          {place ? (
            <span className={'text-muted-foreground'}>{place}</span>
          ) : null}
        </>
      }
      occurredAt={row.occurredAt}
      {...time}
      dataTest={'recent-change-event'}
    />
  );
}

/**
 * Many changes from one bulk load: "Passion Dental Group: 70 practices
 * added", linking to the DSO (or to the practices of their province).
 */
function BulkRow({ row, ...time }: { row: BulkFeedRow } & RowTime) {
  const copy = describeBulk(row);
  const source = sourceLabel(row.source);

  return (
    <RowFrame
      glyph={
        <span
          aria-hidden
          className={
            'bg-muted text-muted-foreground inline-flex size-6 shrink-0 items-center justify-center rounded-md border'
          }
        >
          <HugeiconsIcon
            icon={row.dso ? HierarchySquare01Icon : Building03Icon}
            size={14}
            strokeWidth={1.5}
          />
        </span>
      }
      title={
        <TextLink href={bulkHref(row)} className={'text-foreground'}>
          <Trans
            i18nKey={`site:overview.changes.${copy.key}`}
            values={{ ...copy.values, formatted: formatNumber(row.count) }}
          />
        </TextLink>
      }
      detail={
        <>
          <span className={'text-muted-foreground'}>
            <BulkPlace row={row} />
          </span>

          {source ? (
            <span className={'text-muted-foreground'}>
              <Trans
                i18nKey={'site:overview.changes.source'}
                values={{ source }}
              />
            </span>
          ) : null}
        </>
      }
      occurredAt={row.occurredAt}
      {...time}
      dataTest={'recent-change-bulk'}
    />
  );
}

/** "Edmonton, Alberta", or "Alberta, Ontario and 2 more". */
function BulkPlace({ row }: { row: BulkFeedRow }) {
  if (row.place) return formatCityProvince(row.place.city, row.place.state);

  const names = row.states.map((state) => provinceName(state));

  if (names.length <= MAX_NAMED_REGIONS) return names.join(', ');

  return (
    <Trans
      i18nKey={'site:overview.changes.moreRegions'}
      values={{
        list: names.slice(0, MAX_NAMED_REGIONS).join(', '),
        formatted: formatNumber(names.length - MAX_NAMED_REGIONS),
      }}
    />
  );
}

/** The shared row layout: glyph, title over the detail line, the time. */
function RowFrame({
  glyph,
  title,
  detail,
  occurredAt,
  now,
  timeZone,
  dataTest,
}: {
  glyph: React.ReactNode;
  title: React.ReactNode;
  detail: React.ReactNode;
  occurredAt: string;
  dataTest: string;
} & RowTime) {
  return (
    <li className={'flex items-start gap-3 py-3'} data-test={dataTest}>
      <span className={'mt-0.5 flex shrink-0'}>{glyph}</span>

      <div className={'flex min-w-0 flex-1 flex-col gap-0.5'}>
        <div className={'min-w-0 text-sm break-words'}>{title}</div>

        <p className={'flex flex-wrap gap-x-3 gap-y-0.5 text-sm'}>{detail}</p>
      </div>

      <time
        dateTime={occurredAt}
        className={
          'text-muted-foreground mt-0.5 shrink-0 text-xs whitespace-nowrap tabular-nums'
        }
      >
        {eventTimeLabel(occurredAt, now, timeZone)}
      </time>
    </li>
  );
}
