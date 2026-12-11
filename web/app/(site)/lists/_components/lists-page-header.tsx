import { Trans } from '@kit/ui/trans';

import { SitePageTitle } from '../../_components/site-page';

/**
 * `/lists`' title block: the title and its line on the left, the page's
 * action on the right (under the title on a phone). Hook-free, so the page
 * and its route skeleton draw the same block.
 */
export function ListsPageHeader({ action }: { action: React.ReactNode }) {
  return (
    <div
      className={
        'flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between'
      }
    >
      <SitePageTitle
        title={<Trans i18nKey={'lists:title'} />}
        description={<Trans i18nKey={'lists:description'} />}
      />

      <div className={'flex shrink-0 items-center gap-2'}>{action}</div>
    </div>
  );
}
