import { Add01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { GlobalLoader } from '@kit/ui/global-loader';
import { Skeleton } from '@kit/ui/skeleton';

import { PageTitleBlock } from '~/components/page-title-block';
import { ScrollToTopOnArrival } from '~/components/scroll-to-top-on-arrival';
import { SummaryTilesSkeleton } from '~/components/summary-tiles-skeleton';

import { AdminToolbarSkeleton } from '../_components/admin-list-skeleton';

/** The tracker while it loads: the real title and a stand-in for its
 * button, the four tiles, the toolbar and two area cards of ticket rows. */
export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />
      <ScrollToTopOnArrival />
      <PageTitleBlock
        title="Dev Tracker"
        actions={
          // The button is always on the page, so the loading state shows a
          // static stand-in where the real one lands.
          <Button
            tabIndex={-1}
            aria-hidden
            className="pointer-events-none gap-2"
          >
            <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
            New Ticket
          </Button>
        }
      />
      <div className="mb-4">
        <SummaryTilesSkeleton columns={4} />
      </div>
      <AdminToolbarSkeleton filters={2} pager={false} />
      <div className="flex flex-col gap-4">
        {[4, 3].map((rows, card) => (
          <div key={card} className="bg-card shadow-card rounded-lg border">
            <div className="border-b px-5 py-3">
              <Skeleton className="h-7 w-40" />
            </div>
            <div className="divide-y">
              {Array.from({ length: rows }, (_, row) => (
                <div key={row} className="flex flex-col gap-1 px-5 py-3">
                  <Skeleton className="h-6 w-2/3" />
                  <Skeleton className="h-5 w-1/3" />
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </>
  );
}
