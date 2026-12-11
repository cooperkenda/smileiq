'use client';

import type { ReactNode } from 'react';

import {
  FilterHorizontalIcon,
  ListViewIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import type { ExplorerView } from '~/(site)/practices/_lib/practice-point';
import { formatNumber } from '~/lib/format';

import { ExplorerViewSwitch } from './explorer-view-switch';
import { PracticeSearchInput } from './practice-search-input';

/** A count beside a button label, quieter than the label. */
function ButtonCount({ value }: { value: number }) {
  return (
    <span className={'text-muted-foreground tabular-nums'}>
      {formatNumber(value)}
    </span>
  );
}

/**
 * The map view's floating search panel (top left): the search box over a
 * row with "Filters" (opens the filters sheet) and "Show list" (back to a
 * view with the list). The box leaves room on its left edge for an "ask in
 * plain language" control to come.
 */
export function ExplorerSearchPanel({
  query,
  onQueryChange,
  pending,
  activeFilterCount,
  filtersExpanded,
  onOpenFilters,
  listCount,
  onShowList,
  className,
}: {
  query: string;
  onQueryChange: (value: string) => void;
  pending: boolean;
  activeFilterCount: number;
  filtersExpanded: boolean;
  onOpenFilters: () => void;
  /** How many practices the list would show. */
  listCount: number;
  onShowList: () => void;
  className?: string;
}) {
  const { t } = useTranslation('practices');

  return (
    <section
      aria-label={t('practices:search.label')}
      className={cn(
        'bg-card text-card-foreground shadow-card flex flex-col rounded-lg border',
        className,
      )}
      data-test={'practices-search-panel'}
    >
      <div className={'p-3'}>
        <PracticeSearchInput
          value={query}
          onChange={onQueryChange}
          pending={pending}
          size={'lg'}
        />
      </div>

      <div
        className={
          'flex items-center justify-between gap-2 border-t px-2 py-1.5'
        }
      >
        <Button
          variant={'ghost'}
          className={'h-8 gap-2 px-2.5'}
          aria-haspopup={'dialog'}
          aria-expanded={filtersExpanded}
          onClick={onOpenFilters}
          data-test={'practices-panel-filters'}
        >
          <HugeiconsIcon
            icon={FilterHorizontalIcon}
            size={16}
            strokeWidth={2}
          />
          <Trans i18nKey={'practices:filters.button'} />
          {activeFilterCount > 0 ? (
            <ButtonCount value={activeFilterCount} />
          ) : null}
        </Button>

        <Button
          variant={'ghost'}
          className={'h-8 gap-2 px-2.5'}
          onClick={onShowList}
          data-test={'practices-panel-show-list'}
        >
          <HugeiconsIcon icon={ListViewIcon} size={16} strokeWidth={2} />
          <Trans i18nKey={'practices:views.showList'} />
          <ButtonCount value={listCount} />
        </Button>
      </div>
    </section>
  );
}

/**
 * The map's toolbar (top right in Map and Split): the view switch, then the
 * results actions. Compact icons, each named by a tooltip.
 */
export function ExplorerMapToolbar({
  view,
  onViewChange,
  allowSplit,
  actions,
  className,
}: {
  view: ExplorerView;
  onViewChange: (view: ExplorerView) => void;
  allowSplit: boolean;
  actions: ReactNode;
  className?: string;
}) {
  const { t } = useTranslation('practices');

  return (
    <div
      role={'toolbar'}
      aria-label={t('practices:toolbar.label')}
      className={cn(
        'bg-card text-card-foreground shadow-card flex items-center gap-1 rounded-lg border p-1',
        className,
      )}
      data-test={'practices-map-toolbar'}
    >
      <ExplorerViewSwitch
        value={view}
        onChange={onViewChange}
        allowSplit={allowSplit}
        compact
      />

      <span aria-hidden className={'bg-border mx-1 h-5 w-px'} />

      {actions}
    </div>
  );
}
