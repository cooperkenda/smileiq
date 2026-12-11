'use client';

import dynamic from 'next/dynamic';

import { Skeleton } from '@kit/ui/skeleton';

import type { MarketMapProps } from './market-map.lazy';

/**
 * Leaflet reads `window` as soon as it is imported, so the real map lives in
 * `market-map.lazy.tsx` and is only ever loaded in the browser.
 */
const MarketMapCanvas = dynamic(
  () => import('./market-map.lazy').then((mod) => mod.MarketMapCanvas),
  {
    ssr: false,
    loading: () => <Skeleton className={'h-full w-full rounded-none'} />,
  },
);

/**
 * The market map. Fills its parent, so the parent decides the size. The
 * wrapper is its own stacking context, so the legend floating over the map
 * needs only ordinary z-index values.
 */
export function MarketMap(props: MarketMapProps) {
  return (
    <div
      className={'market-map relative isolate h-full w-full overflow-hidden'}
    >
      <MarketMapCanvas {...props} />
    </div>
  );
}
