import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

/** Mirrors `OverviewStats`: four count cards over two section cards. */
export function OverviewStatsSkeleton() {
  return (
    <div className={'flex flex-col gap-6'} aria-hidden>
      <div className={'grid gap-4 sm:grid-cols-2 lg:grid-cols-4'}>
        {Array.from({ length: 4 }, (_, index) => (
          <Card key={index}>
            <CardHeader className={'pb-2'}>
              <Skeleton className={'h-5 w-28'} />
            </CardHeader>

            <CardContent>
              <Skeleton className={'h-9 w-16'} />
            </CardContent>
          </Card>
        ))}
      </div>

      <div className={'grid gap-4 lg:grid-cols-2'}>
        <Card>
          <CardHeader>
            <Skeleton className={'h-4 w-40'} />
            <Skeleton className={'h-5 w-52'} />
          </CardHeader>

          <CardContent className={'flex flex-col gap-3'}>
            {Array.from({ length: 4 }, (_, index) => (
              <div key={index} className={'flex flex-col gap-1'}>
                <div className={'flex justify-between'}>
                  <Skeleton className={'h-5 w-32'} />
                  <Skeleton className={'h-5 w-8'} />
                </div>
                <Skeleton className={'h-2 w-full rounded-full'} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Skeleton className={'h-4 w-36'} />
            <Skeleton className={'h-5 w-72 max-w-full'} />
          </CardHeader>

          <CardContent className={'flex flex-wrap gap-2'}>
            <Skeleton className={'h-6 w-40 rounded-full'} />
            <Skeleton className={'h-6 w-28 rounded-full'} />
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
