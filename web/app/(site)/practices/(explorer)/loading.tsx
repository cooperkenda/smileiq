import { GlobalLoader } from '@kit/ui/global-loader';

import { ExplorerSkeleton } from '~/(site)/practices/_components/explorer-skeleton';

/**
 * The explorer's shape while the route loads: the header row, the filter
 * rail, table rows and the map. `GlobalLoader` only switches on the thin top
 * progress bar. In the `(explorer)` group so it never flashes on a practice
 * profile.
 */
export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <ExplorerSkeleton />
    </>
  );
}
