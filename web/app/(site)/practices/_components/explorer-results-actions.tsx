'use client';

import type { ReactNode } from 'react';

import { Download01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@kit/ui/tooltip';
import { cn } from '@kit/ui/utils';

import {
  buildPracticesCsv,
  practicesCsvFilename,
} from '~/(site)/practices/_lib/practice-export';
import type { PracticePoint } from '~/(site)/practices/_lib/practice-point';
import { formatNumber } from '~/lib/format';

/** Most practices one "Save results to a list" sends. */
export const SAVE_RESULTS_LIMIT = 500;

/** A download link's object URL outlives the click: iOS reads it late. */
const REVOKE_AFTER_MS = 60_000;

function downloadCsv(points: readonly PracticePoint[]) {
  const blob = new Blob([buildPracticesCsv(points)], {
    type: 'text/csv;charset=utf-8',
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');

  link.href = url;
  link.download = practicesCsvFilename(new Date());
  link.click();

  setTimeout(() => URL.revokeObjectURL(url), REVOKE_AFTER_MS);
}

/**
 * "Save results to a list" and "Export CSV". Both act on the ticked rows
 * when any are ticked, otherwise on every result the list shows. Saving is
 * the host's (`saveResultsAction`, drawn as given) and sends at most
 * `SAVE_RESULTS_LIMIT` ids; exporting is a download built here.
 */
export function ExplorerResultsActions({
  results,
  checkedIds,
  saveResultsAction,
  compact = false,
  className,
}: {
  /** The results the list shows, in list order. */
  results: readonly PracticePoint[];
  checkedIds: ReadonlySet<string>;
  saveResultsAction?: (ids: string[]) => ReactNode;
  /** Icon buttons named by tooltips, for the map toolbar and phones. */
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation('practices');

  const targets =
    checkedIds.size > 0
      ? results.filter((point) => checkedIds.has(point.id))
      : results;
  const count = formatNumber(targets.length);
  const exportLabel = t('practices:actions.exportCsv');
  const exportHint = t('practices:actions.exportHint', {
    count: targets.length,
    formatted: count,
  });

  const saveIds = targets.slice(0, SAVE_RESULTS_LIMIT).map((point) => point.id);
  const save = saveResultsAction ? saveResultsAction(saveIds) : null;

  const exportButton = (
    <Button
      variant={compact ? 'ghost' : 'outline'}
      size={compact ? 'icon' : 'sm'}
      shape={'pill'}
      className={cn(compact ? 'h-8 w-8' : 'h-8 gap-2 px-3 text-sm font-medium')}
      disabled={targets.length === 0}
      onClick={() => downloadCsv(targets)}
      aria-label={compact ? exportHint : undefined}
      data-test={'practices-export-csv'}
    >
      <HugeiconsIcon icon={Download01Icon} size={16} strokeWidth={2} />
      {compact ? null : exportLabel}
    </Button>
  );

  return (
    <div
      className={cn('flex items-center gap-1', className)}
      data-test={'practices-results-actions'}
    >
      {save ? (
        targets.length > SAVE_RESULTS_LIMIT ? (
          <Tooltip>
            <TooltipTrigger asChild>
              <span
                className={'inline-flex'}
                data-test={'practices-save-results'}
              >
                {save}
              </span>
            </TooltipTrigger>

            <TooltipContent>
              {t('practices:actions.saveCapped', {
                limit: formatNumber(SAVE_RESULTS_LIMIT),
                total: count,
              })}
            </TooltipContent>
          </Tooltip>
        ) : (
          <span className={'inline-flex'} data-test={'practices-save-results'}>
            {save}
          </span>
        )
      ) : null}

      <Tooltip>
        <TooltipTrigger asChild>{exportButton}</TooltipTrigger>
        <TooltipContent>{compact ? exportLabel : exportHint}</TooltipContent>
      </Tooltip>
    </div>
  );
}
