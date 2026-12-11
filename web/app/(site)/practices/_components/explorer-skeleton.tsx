import { Skeleton } from '@kit/ui/skeleton';

const RAIL_GROUPS = [4, 6, 3];
const TABLE_ROWS = 12;

/**
 * The practices explorer before its data arrives, in its default shape: the
 * header row, the filter rail, the results bar, then table rows beside the
 * map (split) where there is room and table rows alone where there is not.
 * Shared by `loading.tsx` and the page's Suspense fallback.
 */
export function ExplorerSkeleton() {
  return (
    <div
      aria-hidden
      className={
        'bg-background flex h-[calc(100dvh-var(--site-header-h,3.5rem))] flex-col overflow-hidden'
      }
      data-test={'practices-explorer-skeleton'}
    >
      <div
        className={
          'flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5 md:h-14 md:flex-nowrap md:py-0'
        }
      >
        <div className={'mr-auto flex items-center gap-4'}>
          <Skeleton className={'h-6 w-24'} />
          <Skeleton className={'h-4 w-16'} />
        </div>

        <div className={'flex w-full items-center gap-2 md:w-auto'}>
          <Skeleton className={'h-8 flex-1 rounded-full md:w-64 lg:w-72'} />
          <Skeleton className={'h-8 w-10 rounded-full sm:w-24'} />
        </div>
      </div>

      <div className={'flex min-h-0 flex-1'}>
        <div className={'hidden w-72 shrink-0 border-r md:block'}>
          <div className={'flex h-12 items-center justify-between px-4'}>
            <Skeleton className={'h-4 w-14'} />
            <Skeleton className={'h-4 w-12'} />
          </div>

          {RAIL_GROUPS.map((rows, group) => (
            <div key={group} className={'flex flex-col gap-2 border-t p-4'}>
              <Skeleton className={'h-4 w-24'} />

              {Array.from({ length: rows }, (_, row) => (
                <div key={row} className={'flex items-center gap-2'}>
                  <Skeleton className={'size-4'} />
                  <Skeleton className={'h-4 flex-1'} />
                  <Skeleton className={'h-3 w-6'} />
                </div>
              ))}
            </div>
          ))}
        </div>

        <div className={'flex min-w-0 flex-1 flex-col'}>
          <div className={'flex h-11 shrink-0 items-center border-b px-4'}>
            <Skeleton className={'h-4 w-40'} />
          </div>

          <div className={'flex min-h-0 flex-1'}>
            <div
              className={
                'flex min-w-0 flex-1 flex-col lg:w-[55%] lg:flex-none lg:border-r xl:w-1/2'
              }
            >
              <div className={'flex h-10 items-center gap-4 border-b-2 px-4'}>
                <Skeleton className={'size-4'} />
                <Skeleton className={'h-4 w-24'} />
                <Skeleton className={'ml-auto h-4 w-20'} />
              </div>

              {Array.from({ length: TABLE_ROWS }, (_, row) => (
                <div
                  key={row}
                  className={
                    'flex h-12 shrink-0 items-center gap-4 border-b px-4'
                  }
                >
                  <Skeleton className={'size-4'} />
                  <Skeleton className={'size-7 rounded-full'} />
                  <Skeleton className={'h-4 w-44'} />
                  <Skeleton className={'ml-auto h-4 w-16'} />
                </div>
              ))}
            </div>

            <div className={'bg-muted hidden min-w-0 flex-1 lg:block'} />
          </div>
        </div>
      </div>
    </div>
  );
}
