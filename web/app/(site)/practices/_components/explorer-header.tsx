'use client';

import type { ReactNode } from 'react';

import {
  FilterHorizontalIcon,
  PanelLeftCloseIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { formatNumber } from '~/lib/format';

/**
 * The explorer's top row: the title and the counts on the left, the tools
 * the current view keeps here on the right. On a phone the tools wrap onto
 * a second line under the title.
 *
 * The counts are a list so "Net new" and "Saved" can join "Total" later.
 */
export function ExplorerHeader({
  total,
  search,
  filtersButton,
  tools,
}: {
  /** Practices matching the filters. */
  total: number;
  /** The search box, when the view keeps it here. */
  search?: ReactNode;
  /** The rail or sheet toggle, when the view keeps it here. */
  filtersButton?: ReactNode;
  /** Actions and the view switch, when the view keeps them here. */
  tools?: ReactNode;
}) {
  const { t } = useTranslation('practices');
  const hasTools = Boolean(search || filtersButton || tools);

  return (
    <header
      className={
        'bg-background flex shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2.5 md:h-14 md:flex-nowrap md:py-0'
      }
      data-test={'practices-explorer-header'}
    >
      <div className={'mr-auto flex min-w-0 items-baseline gap-4'}>
        <h1 className={'truncate text-lg font-semibold'}>
          <Trans i18nKey={'practices:title'} />
        </h1>

        <dl
          aria-label={t('practices:counts.label')}
          className={'flex items-baseline gap-4 text-sm whitespace-nowrap'}
          data-test={'practices-counts'}
        >
          <div className={'flex items-baseline gap-1.5'}>
            <dt className={'text-muted-foreground'}>
              <Trans i18nKey={'practices:counts.total'} />
            </dt>

            <dd
              className={'font-semibold tabular-nums'}
              data-test={'practices-count-total'}
            >
              {formatNumber(total)}
            </dd>
          </div>
        </dl>
      </div>

      {hasTools ? (
        <div
          className={
            'flex w-full min-w-0 items-center gap-2 md:w-auto md:shrink-0'
          }
        >
          {search ? (
            <div className={'min-w-0 flex-1 md:w-64 md:flex-none lg:w-72'}>
              {search}
            </div>
          ) : null}

          {filtersButton}
          {tools}
        </div>
      ) : null}
    </header>
  );
}

/**
 * "Filters" with the number of values ticked. Beside the rail it folds and
 * unfolds the rail; on a phone it opens the filters sheet.
 */
export function ExplorerFiltersButton({
  activeCount,
  expanded,
  controls,
  railMode,
  onClick,
}: {
  activeCount: number;
  expanded: boolean;
  /** Id of the rail it folds, when it folds one. */
  controls?: string;
  /** True when it folds the rail rather than opening the sheet. */
  railMode: boolean;
  onClick: () => void;
}) {
  const { t } = useTranslation('practices');
  const label = railMode
    ? t(expanded ? 'practices:filters.hideRail' : 'practices:filters.showRail')
    : t('practices:filters.button');

  return (
    <Button
      variant={'outline'}
      shape={'pill'}
      className={cn(
        'h-8 shrink-0 gap-2 px-3 font-medium',
        railMode && expanded && 'bg-accent',
      )}
      aria-expanded={expanded}
      aria-controls={controls}
      aria-haspopup={railMode ? undefined : 'dialog'}
      title={label}
      onClick={onClick}
      data-test={'practices-filters-toggle'}
    >
      <HugeiconsIcon
        icon={railMode && expanded ? PanelLeftCloseIcon : FilterHorizontalIcon}
        size={15}
        strokeWidth={2}
      />

      {/* Named on a phone too, where only the icon shows. */}
      <span className={'sr-only sm:not-sr-only'}>
        <Trans i18nKey={'practices:filters.button'} />
      </span>

      {activeCount > 0 ? (
        <span
          aria-hidden
          className={
            'bg-primary text-primary-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums'
          }
        >
          {activeCount}
        </span>
      ) : null}

      {activeCount > 0 ? (
        <span className={'sr-only'}>
          <Trans
            i18nKey={'practices:filters.activeCount'}
            count={activeCount}
          />
        </span>
      ) : null}
    </Button>
  );
}
