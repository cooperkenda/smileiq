import { GlobalLoader } from '@kit/ui/global-loader';

import { MarketSkeleton } from './_components/market-skeleton';

/** The market map's shell: its real title over the skeleton panel and map. */
export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <MarketSkeleton />
    </>
  );
}
