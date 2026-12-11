'use client';

import { type ReactNode, useId, useState } from 'react';

import {
  ArrowDown01Icon,
  Search01Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Checkbox } from '@kit/ui/checkbox';
import { Input } from '@kit/ui/input';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import {
  countActiveFilters,
  toggleFilterValue,
} from '~/(site)/practices/_lib/practice-filters';
import {
  type FacetOption,
  OWNERSHIP_TYPES,
  type PracticeFacets,
  type PracticeFilters,
} from '~/(site)/practices/_lib/practice-point';
import { formatNumber, provinceName, titleCase } from '~/lib/format';

import { OWNERSHIP_LABEL_KEY, OwnershipDot } from './practice-ownership';

type Facet = 'ownership' | 'states' | 'dsos' | 'specialties';

/** A group longer than this folds to its first rows and gains a search box. */
const FOLDED_OPTION_COUNT = 8;

export interface PracticeFilterControlsProps {
  /** The filters in force, as parsed from the URL. */
  filters: PracticeFilters;
  /** The options of each group, with the count beside each. */
  facets: PracticeFacets;
  /** Called with the whole next filter set; the host writes it to the URL. */
  onChange: (next: PracticeFilters) => void;
  /** The host is waiting on the server for an earlier change. */
  pending?: boolean;
  /** Id for the "Filters" heading, so a sheet can be named by it. */
  headingId?: string;
  /** Extra classes for the title line (room for a sheet's close button). */
  headerClassName?: string;
  className?: string;
}

interface GroupOption {
  value: string;
  label: string;
  count: number;
  leading?: ReactNode;
}

/**
 * The filters as a vertical stack: a title line with the active count and
 * "Clear all", then one collapsible group of checkboxes per facet, each
 * option with its count. A facet with no options has no group. It knows
 * nothing about where it sits (a rail, a sheet) and leaves the search box to
 * its host.
 */
export function PracticeFilterControls({
  filters,
  facets,
  onChange,
  pending = false,
  headingId,
  headerClassName,
  className,
}: PracticeFilterControlsProps) {
  const { t } = useTranslation('practices');
  const activeCount = countActiveFilters(filters);

  // A ticked value the facet does not list (a stale link) still gets a row,
  // so it can be unticked.
  const withSelected = (options: FacetOption[], selected: string[]) => [
    ...options,
    ...selected
      .filter((value) => !options.some((option) => option.value === value))
      .map((value): FacetOption => ({ value, count: 0 })),
  ];

  const ownershipOptions: GroupOption[] = withSelected(
    facets.ownership,
    filters.ownership,
  ).map((option) => {
    const type = OWNERSHIP_TYPES.find((item) => item === option.value);

    return {
      value: option.value,
      label: type ? t(OWNERSHIP_LABEL_KEY[type]) : titleCase(option.value),
      count: option.count,
      leading: type ? <OwnershipDot type={type} /> : null,
    };
  });

  const stateOptions: GroupOption[] = withSelected(
    facets.states,
    filters.states,
  ).map((option) => ({
    value: option.value,
    label: option.label ?? provinceName(option.value),
    count: option.count,
  }));

  const dsoOptions: GroupOption[] = withSelected(facets.dsos, filters.dsos).map(
    (option) => ({
      value: option.value,
      label: option.label ?? t('practices:filters.dso'),
      count: option.count,
    }),
  );

  const specialtyOptions: GroupOption[] = withSelected(
    facets.specialties,
    filters.specialties,
  ).map((option) => ({
    value: option.value,
    label: option.label ?? titleCase(option.value),
    count: option.count,
  }));

  const toggle = (facet: Facet) => (value: string) =>
    onChange(toggleFilterValue(filters, facet, value));

  return (
    <div
      role={'group'}
      aria-label={t('practices:filters.groupLabel')}
      aria-busy={pending}
      className={cn('flex flex-col', className)}
      data-test={'practice-filter-controls'}
    >
      <div
        className={cn(
          'flex h-12 shrink-0 items-center gap-2 px-4',
          headerClassName,
        )}
      >
        <h2 id={headingId} className={'text-sm font-semibold'}>
          <Trans i18nKey={'practices:filters.groupLabel'} />
        </h2>

        {activeCount > 0 ? (
          <span
            className={
              'bg-primary text-primary-foreground inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums'
            }
            data-test={'practice-filter-active-count'}
          >
            <span aria-hidden>{activeCount}</span>

            <span className={'sr-only'}>
              <Trans
                i18nKey={'practices:filters.activeCount'}
                count={activeCount}
              />
            </span>
          </span>
        ) : null}

        <Button
          variant={'ghost'}
          size={'sm'}
          className={'-mr-2 ml-auto h-7 px-2'}
          disabled={activeCount === 0}
          onClick={() =>
            onChange({
              ...filters,
              states: [],
              ownership: [],
              dsos: [],
              specialties: [],
            })
          }
          data-test={'practice-filter-clear-all'}
        >
          <Trans i18nKey={'practices:filters.clearAll'} />
        </Button>
      </div>

      <FilterGroup
        label={t('practices:filters.ownership')}
        options={ownershipOptions}
        selected={filters.ownership}
        onToggle={toggle('ownership')}
        dataTest={'practice-filter-ownership'}
      />

      <FilterGroup
        label={t('practices:filters.province')}
        searchLabel={t('practices:filters.searchProvinces')}
        emptyMessage={t('practices:filters.noProvinces')}
        options={stateOptions}
        selected={filters.states}
        onToggle={toggle('states')}
        dataTest={'practice-filter-province'}
      />

      <FilterGroup
        label={t('practices:filters.dso')}
        searchLabel={t('practices:filters.searchDsos')}
        emptyMessage={t('practices:filters.noDsos')}
        options={dsoOptions}
        selected={filters.dsos}
        onToggle={toggle('dsos')}
        dataTest={'practice-filter-dso'}
      />

      <FilterGroup
        label={t('practices:filters.specialty')}
        searchLabel={t('practices:filters.searchSpecialties')}
        emptyMessage={t('practices:filters.noSpecialties')}
        options={specialtyOptions}
        selected={filters.specialties}
        onToggle={toggle('specialties')}
        dataTest={'practice-filter-specialty'}
      />
    </div>
  );
}

/**
 * One collapsible group of checkboxes. Draws nothing when it has no options.
 * A long group shows its first rows (and any ticked ones) until "Show more",
 * with a box that narrows the rows as you type.
 */
function FilterGroup({
  label,
  searchLabel,
  emptyMessage,
  options,
  selected,
  onToggle,
  dataTest,
}: {
  label: string;
  searchLabel?: string;
  emptyMessage?: string;
  options: GroupOption[];
  selected: readonly string[];
  onToggle: (value: string) => void;
  dataTest: string;
}) {
  const panelId = useId();
  const [open, setOpen] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [query, setQuery] = useState('');

  if (options.length === 0) return null;

  const long = options.length > FOLDED_OPTION_COUNT;
  const needle = query.trim().toLowerCase();

  const visible = needle
    ? options.filter((option) => option.label.toLowerCase().includes(needle))
    : long && !expanded
      ? options.filter(
          (option, index) =>
            index < FOLDED_OPTION_COUNT || selected.includes(option.value),
        )
      : options;

  const hiddenCount = options.length - visible.length;

  return (
    <section className={'border-t px-2 py-2'} data-test={dataTest}>
      <h3>
        <button
          type={'button'}
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((value) => !value)}
          className={
            'hover:bg-accent focus-visible:ring-ring flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-2 text-left text-sm font-semibold transition-colors focus-visible:ring-1 focus-visible:outline-hidden'
          }
          data-test={`${dataTest}-toggle`}
        >
          <span className={'min-w-0 flex-1 truncate'}>{label}</span>

          {selected.length > 0 ? (
            <span
              aria-hidden
              className={
                'bg-muted inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-xs font-semibold tabular-nums'
              }
            >
              {selected.length}
            </span>
          ) : null}

          <HugeiconsIcon
            icon={ArrowDown01Icon}
            size={16}
            strokeWidth={2}
            className={cn(
              'text-muted-foreground shrink-0 transition-transform',
              open && 'rotate-180',
            )}
          />
        </button>
      </h3>

      {open ? (
        <div id={panelId} className={'flex flex-col gap-1 pt-1'}>
          {long && searchLabel ? (
            <div className={'relative px-2 pb-1'}>
              <HugeiconsIcon
                icon={Search01Icon}
                size={14}
                strokeWidth={2}
                className={
                  'text-muted-foreground pointer-events-none absolute top-4 left-4.5 -translate-y-1/2'
                }
              />

              <Input
                type={'search'}
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                aria-label={searchLabel}
                placeholder={searchLabel}
                autoComplete={'off'}
                className={
                  'bg-background h-8 rounded-full pl-8 text-base md:text-sm [&::-webkit-search-cancel-button]:appearance-none'
                }
                data-test={`${dataTest}-search`}
              />
            </div>
          ) : null}

          <ul>
            {visible.map((option) => {
              const checked = selected.includes(option.value);

              return (
                <li key={option.value}>
                  <label
                    className={
                      'hover:bg-accent flex min-h-8 cursor-pointer items-center gap-2 rounded-md px-2 py-1 text-sm transition-colors'
                    }
                    data-test={`${dataTest}-option`}
                    data-value={option.value}
                  >
                    <Checkbox
                      checked={checked}
                      onCheckedChange={() => onToggle(option.value)}
                    />

                    {option.leading}

                    <span className={'min-w-0 flex-1 truncate'}>
                      {option.label}
                    </span>

                    <span
                      className={'text-muted-foreground text-xs tabular-nums'}
                    >
                      {formatNumber(option.count)}
                    </span>
                  </label>
                </li>
              );
            })}
          </ul>

          {needle && visible.length === 0 && emptyMessage ? (
            <p className={'text-muted-foreground px-2 py-1 text-sm'}>
              {emptyMessage}
            </p>
          ) : null}

          {long && !needle && (expanded || hiddenCount > 0) ? (
            <Button
              variant={'ghost'}
              size={'sm'}
              className={'h-7 self-start px-2'}
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
              data-test={`${dataTest}-more`}
            >
              {expanded ? (
                <Trans i18nKey={'practices:filters.showLess'} />
              ) : (
                <Trans
                  i18nKey={'practices:filters.showMore'}
                  values={{ count: formatNumber(hiddenCount) }}
                />
              )}
            </Button>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
