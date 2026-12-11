import { Card, CardContent } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

import { MarketLayout, MarketTitle } from './market-layout';

/** Mirrors `MarketExplorer`: the real title over skeleton controls and map. */
export function MarketSkeleton() {
  return (
    <MarketLayout
      panel={
        <>
          <MarketTitle />
          <MarketPanelSkeleton />
        </>
      }
      map={<Skeleton className={'h-full w-full rounded-none'} />}
    />
  );
}

/** The panel under the title while the market's data files load. */
export function MarketPanelSkeleton({
  withControls = true,
}: {
  withControls?: boolean;
}) {
  return (
    <div className={'flex flex-col gap-6'} aria-hidden>
      {withControls ? (
        <div className={'flex flex-col gap-4'}>
          <div className={'grid grid-cols-2 gap-2'}>
            <Skeleton className={'h-8 rounded-full'} />
            <Skeleton className={'h-8 rounded-full'} />
            <Skeleton className={'col-span-2 h-8 rounded-full'} />
          </div>

          <Skeleton className={'h-5 w-72 max-w-full'} />
        </div>
      ) : null}

      <Card>
        <CardContent className={'grid grid-cols-2 gap-x-6 gap-y-4 pt-6'}>
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className={'flex flex-col gap-1'}>
              <Skeleton className={'h-4 w-32 max-w-full'} />
              <Skeleton className={'h-7 w-20'} />
            </div>
          ))}
        </CardContent>
      </Card>

      <div className={'flex flex-col gap-3'}>
        <Skeleton className={'h-8 w-64'} />

        {Array.from({ length: 6 }, (_, index) => (
          <Skeleton key={index} className={'h-12 w-full'} />
        ))}
      </div>
    </div>
  );
}
