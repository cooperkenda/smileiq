import { Add01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';

import { Button } from '@kit/ui/button';
import { GlobalLoader } from '@kit/ui/global-loader';
import { Trans } from '@kit/ui/trans';

import { SitePage } from '../../_components/site-page';
import { ListsGridSkeleton } from '../_components/lists-grid-skeleton';
import { ListsPageHeader } from '../_components/lists-page-header';

/** Your lists while they load: the real title block with a stand-in for
 * `New list`, then the card skeletons. */
export default function Loading() {
  return (
    <>
      <GlobalLoader displaySpinner={false} />

      <SitePage>
        <ListsPageHeader
          action={
            <Button
              tabIndex={-1}
              aria-hidden
              className={'pointer-events-none gap-2'}
            >
              <HugeiconsIcon icon={Add01Icon} size={16} strokeWidth={2} />
              <Trans i18nKey={'lists:newList'} />
            </Button>
          }
        />

        <ListsGridSkeleton />
      </SitePage>
    </>
  );
}
