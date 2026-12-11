import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

/**
 * Mirrors `DsoProfile`: the name with its count, the organization and
 * spread cards side by side, then the member practices table.
 */
export function DsoProfileSkeleton() {
  return (
    <div className={'flex flex-col gap-6'} aria-hidden>
      <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
        <Skeleton className={'h-8 w-64 sm:h-9'} />
        <Skeleton className={'h-6 w-24 rounded-full'} />
      </div>

      <div className={'grid gap-6 lg:grid-cols-2'}>
        <Card>
          <CardHeader>
            <Skeleton className={'h-4 w-28'} />
          </CardHeader>

          <CardContent className={'grid gap-4 sm:grid-cols-2'}>
            {Array.from({ length: 5 }, (_, index) => (
              <div key={index} className={'flex flex-col gap-1'}>
                <Skeleton className={'h-4 w-24'} />
                <Skeleton className={'h-5 w-36'} />
              </div>
            ))}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <Skeleton className={'h-4 w-36'} />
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
      </div>

      <Card>
        <CardHeader>
          <Skeleton className={'h-4 w-44'} />
        </CardHeader>

        <CardContent className={'flex flex-col'}>
          <Skeleton className={'mb-2 h-8 w-full'} />
          {Array.from({ length: 8 }, (_, index) => (
            <div key={index} className={'flex h-12 items-center border-b'}>
              <Skeleton className={'h-5 w-full'} />
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
