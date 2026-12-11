'use client';

import {
  LayoutTable01Icon,
  LayoutTwoColumnIcon,
  MapsIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import type { IconSvgElement } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Tooltip, TooltipContent, TooltipTrigger } from '@kit/ui/tooltip';
import { cn } from '@kit/ui/utils';

import type { ExplorerView } from '~/(site)/practices/_lib/practice-point';

const OPTIONS: {
  view: ExplorerView;
  icon: IconSvgElement;
  labelKey: string;
}[] = [
  {
    view: 'table',
    icon: LayoutTable01Icon,
    labelKey: 'practices:views.table',
  },
  {
    view: 'split',
    icon: LayoutTwoColumnIcon,
    labelKey: 'practices:views.split',
  },
  { view: 'map', icon: MapsIcon, labelKey: 'practices:views.map' },
];

/**
 * The Table, Split, Map switch: a segmented group of toggle buttons. Split
 * needs room for two panes, so the host leaves it out on a narrow screen.
 * `compact` draws the icons alone, each named by a tooltip, for the map
 * toolbar.
 */
export function ExplorerViewSwitch({
  value,
  onChange,
  allowSplit,
  compact = false,
  className,
}: {
  /** The view on screen. */
  value: ExplorerView;
  onChange: (view: ExplorerView) => void;
  allowSplit: boolean;
  compact?: boolean;
  className?: string;
}) {
  const { t } = useTranslation('practices');

  return (
    <div
      role={'group'}
      aria-label={t('practices:views.label')}
      className={cn(
        'bg-muted inline-flex shrink-0 items-center rounded-lg p-0.5',
        className,
      )}
      data-test={'practices-view-switch'}
    >
      {OPTIONS.filter((option) => allowSplit || option.view !== 'split').map(
        (option) => {
          const active = option.view === value;
          const label = t(option.labelKey);

          const button = (
            <button
              key={option.view}
              type={'button'}
              aria-pressed={active}
              aria-label={compact ? label : undefined}
              onClick={() => onChange(option.view)}
              className={cn(
                'focus-visible:ring-ring inline-flex h-8 cursor-pointer items-center justify-center gap-1.5 rounded-md text-sm font-medium transition-colors focus-visible:ring-1 focus-visible:outline-hidden',
                compact ? 'w-8' : 'px-3',
                active
                  ? 'bg-background text-foreground'
                  : 'text-muted-foreground hover:bg-background/60 hover:text-foreground',
              )}
              data-test={`practices-view-${option.view}`}
            >
              <HugeiconsIcon icon={option.icon} size={15} strokeWidth={2} />
              {compact ? null : label}
            </button>
          );

          if (!compact) return button;

          return (
            <Tooltip key={option.view}>
              <TooltipTrigger asChild>{button}</TooltipTrigger>
              <TooltipContent>{label}</TooltipContent>
            </Tooltip>
          );
        },
      )}
    </div>
  );
}
