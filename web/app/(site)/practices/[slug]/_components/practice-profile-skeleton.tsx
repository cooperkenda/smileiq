import { Card, CardContent, CardHeader } from '@kit/ui/card';
import { Skeleton } from '@kit/ui/skeleton';

import { PRACTICE_SECTION_GRID_CLASS } from './practice-profile';

/** Field rows per card in the two-column grid, in the profile's order. */
const FIELD_CARDS = [6, 9, 7, 8, 3, 11, 3, 4];

/**
 * Mirrors `PracticeProfile`: the title block (favicon, name, badges, the
 * meta line), the eight field cards in two columns, then the four
 * full-width cards.
 */
export function PracticeProfileSkeleton() {
  return (
    <div className={'flex flex-col gap-6'} aria-hidden>
      <div className={'flex flex-col gap-2'}>
        <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
          <div className={'flex items-center gap-2'}>
            <Skeleton className={'size-7'} />
            <Skeleton className={'h-8 w-56 sm:h-9 sm:w-72'} />
          </div>

          <div className={'flex gap-2'}>
            <Skeleton className={'h-6 w-20 rounded-full'} />
            <Skeleton className={'h-6 w-16 rounded-full'} />
          </div>
        </div>

        <Skeleton className={'h-5 w-80 max-w-full'} />
      </div>

      <div className={PRACTICE_SECTION_GRID_CLASS}>
        {FIELD_CARDS.map((fields, index) => (
          <Card key={index}>
            <CardHeader>
              <Skeleton className={'h-4 w-32'} />
            </CardHeader>

            <CardContent className={'grid gap-4 sm:grid-cols-2'}>
              {Array.from({ length: fields }, (_, field) => (
                <div key={field} className={'flex flex-col gap-1'}>
                  <Skeleton className={'h-4 w-24'} />
                  <Skeleton className={'h-5 w-36'} />
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>

      {Array.from({ length: 4 }, (_, index) => (
        <Card key={index}>
          <CardHeader>
            <Skeleton className={'h-4 w-36'} />
          </CardHeader>

          <CardContent>
            <Skeleton className={'mx-auto my-4 h-5 w-56'} />
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
