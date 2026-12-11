'use client';

import { useTranslation } from 'react-i18next';

import { Badge } from '@kit/ui/badge';
import { cn } from '@kit/ui/utils';

import type { ResearchMode, ResearchStatus } from '../_lib/research';

/** The gray pill with one state dot (DESIGN.md §6): running is under way
 * (and pulses), succeeded finished, failed failed, stalled needs attention. */
const STATUS_DOT: Record<ResearchStatus, string> = {
  running: 'bg-brand-progress animate-pulse',
  succeeded: 'bg-brand-success',
  failed: 'bg-destructive',
  stalled: 'bg-warning',
};

export function ResearchStatusBadge({
  status,
  className,
}: {
  status: ResearchStatus;
  className?: string;
}) {
  const { t } = useTranslation('common');
  return (
    <Badge
      variant="neutral"
      dot={STATUS_DOT[status]}
      className={cn('whitespace-nowrap', className)}
      data-test={`research-status-${status}`}
    >
      {t(`adminResearch.statuses.${status}`)}
    </Badge>
  );
}

/** Quick or Full: a category, so no dot. */
export function ResearchModeBadge({ mode }: { mode: ResearchMode }) {
  const { t } = useTranslation('common');
  return (
    <Badge variant="neutral" className="whitespace-nowrap">
      {t(`adminResearch.modes.${mode}`)}
    </Badge>
  );
}
