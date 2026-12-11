import { GlobalLoader } from '@kit/ui/global-loader';
import { Skeleton } from '@kit/ui/skeleton';

import { PageTitleBlock } from '~/components/page-title-block';
import { ScrollToTopOnArrival } from '~/components/scroll-to-top-on-arrival';
import { SummaryTilesSkeleton } from '~/components/summary-tiles-skeleton';
import { createI18nServerInstance } from '~/lib/i18n/i18n.server';

/** The Research page while it loads: the real title, the Run Research
 * card's controls, the three tiles and a table of run rows. */
export default async function Loading() {
  const i18n = await createI18nServerInstance();

  return (
    <>
      <GlobalLoader displaySpinner={false} />
      <ScrollToTopOnArrival />
      <PageTitleBlock title={i18n.t('common:adminResearch.title')} />

      <div className="bg-card shadow-card mb-4 rounded-lg border p-4">
        <Skeleton className="mb-3 h-6 w-32" />
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex flex-col gap-1.5 sm:w-80">
            <Skeleton className="h-5 w-16" />
            <Skeleton className="h-9 w-full" />
          </div>
          <div className="flex flex-col gap-1.5">
            <Skeleton className="h-5 w-12" />
            <Skeleton className="h-10 w-32" />
          </div>
          <Skeleton className="h-9 w-36" />
        </div>
        <Skeleton className="mt-3 h-5 w-96 max-w-full" />
      </div>

      <div className="mb-4">
        <SummaryTilesSkeleton columns={3} />
      </div>

      <div className="bg-card shadow-card mb-6 rounded-lg border">
        <div className="flex h-10 items-center gap-6 border-b-2 px-5">
          {[24, 12, 14, 20, 12, 12, 16, 20].map((width, i) => (
            <Skeleton
              key={i}
              className="h-4"
              style={{ width: `${width * 4}px` }}
            />
          ))}
        </div>
        <div className="divide-y">
          {Array.from({ length: 6 }, (_, row) => (
            <div key={row} className="flex h-12 items-center gap-6 px-5">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-5 w-14 rounded-full" />
              <Skeleton className="h-5 w-20 rounded-full" />
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-5 w-12" />
            </div>
          ))}
        </div>
      </div>
    </>
  );
}
