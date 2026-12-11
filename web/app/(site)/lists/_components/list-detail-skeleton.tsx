import { Skeleton } from '@kit/ui/skeleton';

/**
 * Mirrors `ListDetail`: the name with its count pill, the description and
 * date lines, the three actions, then the table card's header and rows.
 */
export function ListDetailSkeleton() {
  return (
    <div className={'flex flex-col gap-6'} aria-hidden>
      <div
        className={
          'flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between'
        }
      >
        <div className={'flex flex-col gap-2'}>
          <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
            <Skeleton className={'h-8 w-64 sm:h-9'} />
            <Skeleton className={'h-6 w-24 rounded-full'} />
          </div>
          <Skeleton className={'h-6 w-80 max-w-full'} />
          <Skeleton className={'h-5 w-36'} />
        </div>

        <div className={'flex flex-wrap items-center gap-2'}>
          <Skeleton className={'h-9 w-32'} />
          <Skeleton className={'h-9 w-20'} />
          <Skeleton className={'h-9 w-24'} />
        </div>
      </div>

      <div
        className={'bg-card shadow-card rounded-lg border px-4 py-2 sm:px-6'}
      >
        <div className={'flex h-10 items-center border-b-2'}>
          <Skeleton className={'h-5 w-full'} />
        </div>
        {Array.from({ length: 6 }, (_, index) => (
          <div key={index} className={'flex h-12 items-center border-b'}>
            <Skeleton className={'h-5 w-full'} />
          </div>
        ))}
      </div>
    </div>
  );
}
