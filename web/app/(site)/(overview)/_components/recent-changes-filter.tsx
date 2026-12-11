import Link from 'next/link';

import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import {
  FEED_PAGE_SIZE,
  RECENT_CHANGE_FILTERS,
  type RecentChangeFilter,
  recentChangesHref,
} from '../_lib/recent-changes';

/**
 * The feed's kind-of-change chips (All, Added, Ownership, Status,
 * Researched): links that set `?changes=`, on the explorer's segmented
 * switch recipe. A new filter starts again at one page, and the page keeps
 * its scroll position. Scrolls sideways on a narrow phone.
 */
export function RecentChangesFilter({
  value,
  label,
}: {
  value: RecentChangeFilter;
  /** The group's accessible name. */
  label: string;
}) {
  return (
    <nav aria-label={label} className={'-mx-1 max-w-full overflow-x-auto px-1'}>
      <ul
        className={
          'bg-muted inline-flex shrink-0 items-center rounded-lg p-0.5'
        }
      >
        {RECENT_CHANGE_FILTERS.map((filter) => {
          const active = filter === value;

          return (
            <li key={filter}>
              <Link
                href={recentChangesHref({ filter, rows: FEED_PAGE_SIZE })}
                scroll={false}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'focus-visible:ring-ring inline-flex h-8 cursor-pointer items-center rounded-md px-3 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-1 focus-visible:outline-hidden',
                  active
                    ? 'bg-background text-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
                data-test={`recent-changes-filter-${filter}`}
              >
                <Trans i18nKey={`site:overview.changes.filters.${filter}`} />
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
