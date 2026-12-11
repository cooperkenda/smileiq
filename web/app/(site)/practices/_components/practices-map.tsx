'use client';

import dynamic from 'next/dynamic';

import { Skeleton } from '@kit/ui/skeleton';
import { cn } from '@kit/ui/utils';

import type { PracticesMapProps } from '../_lib/practice-point';

/**
 * Leaflet reads `window` as soon as it is imported, so the real map lives in
 * `practices-map.lazy.tsx` and is only ever loaded in the browser.
 */
const PracticesMapCanvas = dynamic(
  () => import('./practices-map.lazy').then((mod) => mod.PracticesMapCanvas),
  {
    ssr: false,
    loading: () => <Skeleton className={'h-full w-full rounded-none'} />,
  },
);

/**
 * The practices map. Fills its parent, so the parent decides the size. The
 * wrapper is its own stacking context: floating panels placed beside it sit
 * above the map with ordinary z-index values.
 */
export function PracticesMap({ className, ...props }: PracticesMapProps) {
  return (
    <div
      className={cn(
        'relative isolate h-full w-full overflow-hidden',
        className,
      )}
    >
      <PracticesMapCanvas {...props} />
    </div>
  );
}
