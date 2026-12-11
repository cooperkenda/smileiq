'use client';

import { useId } from 'react';

import { Button } from '@kit/ui/button';
import { Sheet, SheetContent } from '@kit/ui/sheet';
import { Trans } from '@kit/ui/trans';

import type {
  PracticeFacets,
  PracticeFilters,
} from '~/(site)/practices/_lib/practice-point';
import { formatNumber } from '~/lib/format';

import { PracticeFilterControls } from './practice-filter-controls';

/**
 * The filter rail as a sheet from the left, for a phone and for the map
 * view (which has no rail). The same controls as the rail, and a button
 * that closes the sheet on the results.
 */
export function ExplorerFilterSheet({
  open,
  onOpenChange,
  filters,
  facets,
  onChange,
  pending,
  resultCount,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  filters: PracticeFilters;
  facets: PracticeFacets;
  onChange: (next: PracticeFilters) => void;
  pending: boolean;
  /** Practices matching the filters, for the closing button. */
  resultCount: number;
}) {
  const headingId = useId();

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent
        side={'left'}
        aria-labelledby={headingId}
        aria-describedby={undefined}
        className={'flex w-[85%] flex-col gap-0 p-0 sm:max-w-sm'}
        data-test={'practices-filter-sheet'}
      >
        <PracticeFilterControls
          filters={filters}
          facets={facets}
          onChange={onChange}
          pending={pending}
          headingId={headingId}
          headerClassName={'pr-12'}
          className={'min-h-0 flex-1 overflow-y-auto'}
        />

        <div className={'border-t p-3'}>
          <Button
            className={'w-full'}
            onClick={() => onOpenChange(false)}
            data-test={'practices-filter-sheet-done'}
          >
            <Trans
              i18nKey={'practices:filters.showResults'}
              count={resultCount}
              values={{ formatted: formatNumber(resultCount) }}
            />
          </Button>
        </div>
      </SheetContent>
    </Sheet>
  );
}
