import { Trans } from '@kit/ui/trans';

import { SectionCard } from '../../_components/section-card';

/**
 * The "Recent changes" card around the feed and its skeleton alike: the
 * title, the description, the filter row, then the body.
 */
export function RecentChangesFrame({
  filter,
  children,
}: React.PropsWithChildren<{ filter: React.ReactNode }>) {
  return (
    <SectionCard
      title={<Trans i18nKey={'site:overview.changes.title'} />}
      description={<Trans i18nKey={'site:overview.changes.description'} />}
    >
      <div className={'flex flex-col gap-4'} data-test={'recent-changes'}>
        {filter}

        {children}
      </div>
    </SectionCard>
  );
}
