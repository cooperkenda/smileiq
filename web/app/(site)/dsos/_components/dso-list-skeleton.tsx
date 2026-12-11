import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

import { DSO_GRID_CLASS } from './dso-list';

/** Mirrors `DsoList`: a grid of DSO cards. */
export function DsoListSkeleton() {
  return (
    <div className={DSO_GRID_CLASS} aria-hidden>
      {Array.from({ length: 3 }, (_, index) => (
        <Card key={index}>
          <CardHeader>
            <Skeleton className={'h-4 w-44'} />
            <Skeleton className={'h-5 w-32'} />
          </CardHeader>

          <CardContent>
            <Skeleton className={'h-6 w-24 rounded-full'} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
