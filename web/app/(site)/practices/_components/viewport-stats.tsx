import { type ReactNode, useId } from 'react';

import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import {
  OWNERSHIP_TYPES,
  type OwnershipSummary,
} from '~/(site)/practices/_lib/practice-point';
import { formatNumber } from '~/lib/format';

import {
  OWNERSHIP_DOT_CLASS,
  OwnershipDot,
  OwnershipLabel,
} from './practice-ownership';

function formatPercent(share: number): string {
  return `${Math.round(share * 100)}%`;
}

/**
 * How many practices a set holds and how their ownership splits: a count, a
 * slim stacked bar and a legend. The legend names every colour with its
 * count and share, so it also works as the key to the pin colours.
 *
 * It sizes itself to its own width: given room it shows the bar and legend,
 * in a narrow slot it is the count alone.
 */
export function ViewportStats({
  summary,
  hint,
  className,
}: {
  summary: OwnershipSummary;
  /** A short line after the count when the set is empty ("Zoom out"). */
  hint?: ReactNode;
  className?: string;
}) {
  const headingId = useId();
  const empty = summary.total === 0;

  return (
    <div className={cn('@container flex w-full justify-center', className)}>
      <section
        aria-labelledby={headingId}
        className={
          'bg-card text-card-foreground shadow-card pointer-events-auto flex max-w-full flex-col gap-2 rounded-full border px-4 py-2 @[38rem]:rounded-lg @[38rem]:py-3'
        }
        data-test={'practices-viewport-stats'}
      >
        <h2 id={headingId} className={'sr-only'}>
          <Trans i18nKey={'practices:stats.regionLabel'} />
        </h2>

        <div className={'flex items-center gap-4'}>
          <p
            aria-live={'polite'}
            aria-atomic={'true'}
            className={'text-sm font-semibold whitespace-nowrap tabular-nums'}
            data-test={'practices-in-view-count'}
          >
            {empty ? (
              <Trans i18nKey={'practices:stats.noneInView'} />
            ) : (
              <>
                {/* The full sentence where it fits, the count alone where
                    it does not. */}
                <span className={'@[24rem]:hidden'}>
                  <Trans
                    i18nKey={'practices:stats.inView'}
                    count={summary.total}
                    values={{ formatted: formatNumber(summary.total) }}
                  />
                </span>

                <span className={'hidden @[24rem]:inline'}>
                  <Trans
                    i18nKey={'practices:stats.mappedInView'}
                    count={summary.total}
                    values={{ formatted: formatNumber(summary.total) }}
                  />
                </span>
              </>
            )}

            {empty && hint ? (
              <span className={'text-muted-foreground font-normal'}>
                {'. '}
                {hint}
              </span>
            ) : null}
          </p>

          {/* Decorative: the legend below carries the same numbers as text. */}
          <div
            aria-hidden
            className={
              'bg-muted hidden h-1.5 min-w-40 flex-1 gap-px overflow-hidden rounded-full @[38rem]:flex'
            }
          >
            {OWNERSHIP_TYPES.map((type) =>
              summary.counts[type] > 0 ? (
                <span
                  key={type}
                  className={cn(
                    'h-full transition-[width] duration-300',
                    OWNERSHIP_DOT_CLASS[type],
                  )}
                  style={{ width: `${summary.shares[type] * 100}%` }}
                />
              ) : null,
            )}
          </div>
        </div>

        <ul
          className={
            'hidden flex-wrap items-center gap-x-5 gap-y-1 text-xs @[38rem]:flex'
          }
          data-test={'practices-ownership-legend'}
        >
          {OWNERSHIP_TYPES.map((type) => (
            <li key={type} className={'flex items-center gap-1.5'}>
              <OwnershipDot type={type} />

              <span className={'font-medium'}>
                <OwnershipLabel type={type} />
              </span>

              <span className={'tabular-nums'}>
                {formatNumber(summary.counts[type])}
              </span>

              <span className={'text-muted-foreground tabular-nums'}>
                {formatPercent(summary.shares[type])}
              </span>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
