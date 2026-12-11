import { formatNumber } from '~/lib/format';

import { TextLink } from './text-link';

export interface DistributionRow {
  key: string;
  label: React.ReactNode;
  count: number;
  /** Makes the label a link, e.g. to the list filtered to this row. */
  href?: string;
}

/**
 * A ranked list of counts, each with a bar showing its share of `total`
 * (practices by province on the overview and on a DSO profile).
 */
export function DistributionBars({
  rows,
  total,
}: {
  rows: DistributionRow[];
  total: number;
}) {
  return (
    <ul className={'flex flex-col gap-3'}>
      {rows.map((row) => {
        const percent = total > 0 ? Math.round((row.count / total) * 100) : 0;

        return (
          <li key={row.key} className={'flex flex-col gap-1'}>
            <div className={'flex justify-between gap-4 text-sm'}>
              {row.href ? (
                <TextLink href={row.href} className={'text-foreground'}>
                  {row.label}
                </TextLink>
              ) : (
                <span>{row.label}</span>
              )}

              <span className={'text-muted-foreground tabular-nums'}>
                {formatNumber(row.count)}
              </span>
            </div>

            <div
              aria-hidden
              className={'bg-muted h-2 overflow-hidden rounded-full'}
            >
              <div
                className={'bg-primary h-full rounded-full'}
                style={{ width: `${percent}%` }}
              />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
