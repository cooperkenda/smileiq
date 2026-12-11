import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

export const LISTS_GRID_CLASS = 'grid gap-4 sm:grid-cols-2 lg:grid-cols-3';

/** Mirrors `ListsGrid`: three list cards, the name and description over
 * the count pill and the date. */
export function ListsGridSkeleton() {
  return (
    <div className={LISTS_GRID_CLASS} aria-hidden>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index} className={'flex h-full flex-col'}>
          <CardHeader className={'flex-1'}>
            <Skeleton className={'h-5 w-40'} />
            <Skeleton className={'h-4 w-56'} />
          </CardHeader>

          <CardContent className={'flex items-center justify-between gap-4'}>
            <Skeleton className={'h-5 w-24 rounded-full'} />
            <Skeleton className={'h-4 w-28'} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
