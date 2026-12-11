import { Skeleton } from '@kit/ui/skeleton';

import { RecentChangesFrame } from './recent-changes-frame';

/** Rows the skeleton draws under each of its two days. */
const SKELETON_DAYS = [4, 3];

/**
 * Mirrors `RecentChanges`: the real card title, the chip group, then two
 * days of rows (24px glyph, a title over a detail line, the time).
 */
export function RecentChangesSkeleton() {
  return (
    <RecentChangesFrame
      filter={
        <div
          className={'bg-muted inline-flex w-fit rounded-lg p-0.5'}
          aria-hidden
        >
          {[28, 52, 76, 52, 84].map((width, index) => (
            <span key={index} className={'inline-flex h-8 items-center px-3'}>
              <Skeleton className={'bg-background h-4'} style={{ width }} />
            </span>
          ))}
        </div>
      }
    >
      <div className={'flex flex-col gap-4'} aria-hidden>
        {SKELETON_DAYS.map((rows, day) => (
          <div key={day}>
            <Skeleton className={'my-0.5 h-3 w-24'} />

            <ul className={'divide-y'}>
              {Array.from({ length: rows }, (_, index) => (
                <li key={index} className={'flex items-start gap-3 py-3'}>
                  <Skeleton className={'mt-0.5 size-6 shrink-0'} />

                  <div className={'flex min-w-0 flex-1 flex-col gap-0.5'}>
                    <Skeleton className={'my-0.5 h-4 w-48 max-w-full'} />
                    <Skeleton className={'my-0.5 h-4 w-64 max-w-full'} />
                  </div>

                  <Skeleton className={'mt-0.5 h-4 w-14 shrink-0'} />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </RecentChangesFrame>
  );
}
