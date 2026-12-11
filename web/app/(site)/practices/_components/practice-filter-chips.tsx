'use client';

import { Cancel01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { toggleFilterValue } from '~/(site)/practices/_lib/practice-filters';
import type {
  PracticeFacets,
  PracticeFilters,
} from '~/(site)/practices/_lib/practice-point';
import { provinceName, titleCase } from '~/lib/format';

import { OWNERSHIP_LABEL_KEY } from './practice-ownership';

interface FilterChip {
  facet: 'states' | 'ownership' | 'dsos' | 'specialties';
  value: string;
  text: string;
}

/**
 * The filter values in force as removable chips, one per ticked value, with
 * one control that clears them all. Draws nothing when no filter is set. The
 * search text is not a filter and is left alone.
 */
export function PracticeFilterChips({
  filters,
  facets,
  onChange,
  className,
}: {
  filters: PracticeFilters;
  /** Only read for the names behind DSO ids. */
  facets: PracticeFacets;
  onChange: (next: PracticeFilters) => void;
  className?: string;
}) {
  const { t } = useTranslation('practices');

  const chip = (label: string, value: string | undefined) =>
    value ? t('practices:filters.chip', { label, value }) : label;

  const chips: FilterChip[] = [
    ...filters.ownership.map(
      (type): FilterChip => ({
        facet: 'ownership',
        value: type,
        text: chip(
          t('practices:filters.ownership'),
          t(OWNERSHIP_LABEL_KEY[type]),
        ),
      }),
    ),
    ...filters.states.map(
      (code): FilterChip => ({
        facet: 'states',
        value: code,
        text: chip(t('practices:filters.province'), provinceName(code)),
      }),
    ),
    ...filters.dsos.map(
      (id): FilterChip => ({
        facet: 'dsos',
        value: id,
        // A DSO the facet does not name (a stale link) is the bare label.
        text: chip(
          t('practices:filters.dso'),
          facets.dsos.find((option) => option.value === id)?.label,
        ),
      }),
    ),
    ...filters.specialties.map(
      (name): FilterChip => ({
        facet: 'specialties',
        value: name,
        text: chip(t('practices:filters.specialty'), titleCase(name)),
      }),
    ),
  ];

  if (chips.length === 0) return null;

  return (
    <div
      className={cn('flex flex-wrap items-center gap-2', className)}
      data-test={'practice-filter-chips'}
    >
      {chips.map(({ facet, value, text }) => (
        <button
          key={`${facet}:${value}`}
          type={'button'}
          onClick={() => onChange(toggleFilterValue(filters, facet, value))}
          aria-label={t('practices:filters.remove', { label: text })}
          className={
            'bg-card hover:bg-accent focus-visible:ring-ring inline-flex h-7 max-w-full cursor-pointer items-center gap-1.5 rounded-full border pr-2 pl-2.5 text-xs font-medium transition-colors focus-visible:ring-1 focus-visible:outline-hidden'
          }
          data-test={'practice-filter-chip'}
          data-facet={facet}
        >
          <span className={'truncate'}>{text}</span>

          <HugeiconsIcon
            icon={Cancel01Icon}
            size={12}
            strokeWidth={2}
            className={'text-muted-foreground shrink-0'}
          />
        </button>
      ))}

      <Button
        variant={'ghost'}
        size={'sm'}
        className={'h-7 px-2'}
        onClick={() =>
          onChange({
            ...filters,
            states: [],
            ownership: [],
            dsos: [],
            specialties: [],
          })
        }
        data-test={'practice-filter-chips-clear'}
      >
        <Trans i18nKey={'practices:filters.clearAll'} />
      </Button>
    </div>
  );
}
