'use client';

import { type ReactNode, useEffect, useRef } from 'react';

import {
  ArrowDown02Icon,
  ArrowLeft01Icon,
  ArrowRight01Icon,
  ArrowUp02Icon,
  ArrowUpDownIcon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Checkbox } from '@kit/ui/checkbox';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@kit/ui/table';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { PracticeFavicon } from '~/(site)/_components/practice-favicon';
import {
  PRACTICE_PAGE_SIZE,
  type PracticePoint,
  type PracticeSortColumn,
  type SortDirection,
} from '~/(site)/practices/_lib/practice-point';
import {
  paginate,
  sortPracticePoints,
} from '~/(site)/practices/_lib/practice-table';
import { formatDate, formatNumber, provinceName } from '~/lib/format';

import { OwnershipDot, OwnershipLabel } from './practice-ownership';

export interface PracticeResultsTableProps {
  /** Every row, in any order: the table sorts and pages them itself. */
  points: PracticePoint[];
  sort: PracticeSortColumn;
  dir: SortDirection;
  /** 1-based; a page past the end shows the last one. */
  page: number;
  /** The practice open in the preview, whose row is highlighted. */
  selectedId: string | null;
  /** The rows whose checkbox is ticked, on any page. */
  checkedIds: ReadonlySet<string>;
  onSortChange: (sort: PracticeSortColumn, dir: SortDirection) => void;
  onPageChange: (page: number) => void;
  onSelect: (id: string) => void;
  onCheckedChange: (checkedIds: ReadonlySet<string>) => void;
  /** Actions for the ticked rows, drawn in the selection bar. */
  bulkActions?: (selectedIds: string[]) => ReactNode;
  /** Shown in place of the table when `points` is empty. */
  empty?: ReactNode;
  /** The host is waiting on the server for new rows. */
  pending?: boolean;
  className?: string;
}

interface Column {
  id: PracticeSortColumn;
  labelKey: string;
  /**
   * Hides the column until the table is this wide. The table sizes its
   * columns to its own width, so it fits a split pane or a phone unaided.
   */
  visibility: string;
  /** Extra classes for the column's header and body cells. */
  cellClassName?: string;
  /** Whether a practice has nothing to show in this column. */
  isEmpty: (point: PracticePoint) => boolean;
  render: (point: PracticePoint) => ReactNode;
}

function truncated(value: string, className: string) {
  return (
    <span className={cn('block truncate', className)} title={value}>
      {value}
    </span>
  );
}

// In the order they are drawn. The first to go as the table narrows are the
// ones with the latest `visibility` breakpoint.
const COLUMNS: Column[] = [
  {
    id: 'name',
    labelKey: 'practices:table.practice',
    visibility: '',
    // Takes the width the other columns leave and cuts the name to fit.
    cellClassName: 'w-full max-w-0 min-w-44',
    isEmpty: () => false,
    render: (point) => (
      <span className={'flex min-w-0 items-center gap-3'}>
        <PracticeFavicon
          domain={point.domain}
          size={28}
          className={'size-7 rounded-full border object-contain'}
        />

        <button
          type={'button'}
          title={point.name}
          className={
            'focus-visible:ring-ring min-w-0 cursor-pointer truncate rounded-md text-left font-medium underline-offset-4 group-hover/row:underline focus-visible:ring-1 focus-visible:outline-hidden'
          }
          data-test={'practice-table-name'}
        >
          {point.name}
        </button>
      </span>
    ),
  },
  {
    id: 'city',
    labelKey: 'practices:table.city',
    visibility: 'hidden @[30rem]:table-cell',
    isEmpty: (point) => !point.city,
    render: (point) => (point.city ? truncated(point.city, 'max-w-40') : null),
  },
  {
    id: 'state',
    labelKey: 'practices:table.province',
    visibility: 'hidden @[50rem]:table-cell',
    isEmpty: (point) => !point.state,
    render: (point) => (point.state ? provinceName(point.state) : null),
  },
  {
    id: 'ownership',
    labelKey: 'practices:table.ownership',
    visibility: '',
    isEmpty: () => false,
    render: (point) => (
      <span className={'inline-flex items-center gap-2'}>
        <OwnershipDot type={point.ownershipType} />
        <OwnershipLabel type={point.ownershipType} />
      </span>
    ),
  },
  {
    id: 'dso',
    labelKey: 'practices:table.dso',
    visibility: 'hidden @[40rem]:table-cell',
    isEmpty: (point) => !point.dso,
    render: (point) =>
      point.dso ? truncated(point.dso.name, 'max-w-48') : null,
  },
  {
    id: 'dentists',
    labelKey: 'practices:table.dentists',
    visibility: 'hidden @[64rem]:table-cell',
    cellClassName: 'text-right tabular-nums',
    isEmpty: (point) => point.dentistCount === null,
    render: (point) =>
      point.dentistCount === null ? null : formatNumber(point.dentistCount),
  },
  {
    id: 'verified',
    labelKey: 'practices:table.lastVerified',
    visibility: 'hidden @[58rem]:table-cell',
    cellClassName: 'tabular-nums',
    isEmpty: (point) => !point.lastVerifiedAt,
    render: (point) =>
      point.lastVerifiedAt ? formatDate(point.lastVerifiedAt, '') : null,
  },
];

const HEAD_CELL =
  'bg-background text-foreground sticky top-0 z-10 h-10 border-b-2 py-0 pr-2 pl-4 text-sm font-semibold whitespace-nowrap';

const BODY_CELL = 'h-12 border-b py-2.5 pr-2 pl-4 text-sm whitespace-nowrap';

/**
 * The practices as a table: sortable headers, a page of rows at a time, a
 * checkbox per row with select-all for the page, and a bar for the ticked
 * rows. Clicking a row selects that practice. A column with nothing to show
 * in any row is left out, and columns drop as the table narrows.
 *
 * It knows nothing about the map, the filters or the URL: the host owns the
 * sort, the page, the selection and the ticked rows.
 */
export function PracticeResultsTable({
  points,
  sort,
  dir,
  page,
  selectedId,
  checkedIds,
  onSortChange,
  onPageChange,
  onSelect,
  onCheckedChange,
  bulkActions,
  empty,
  pending = false,
  className,
}: PracticeResultsTableProps) {
  const { t } = useTranslation('practices');
  const rootRef = useRef<HTMLDivElement>(null);

  const sorted = sortPracticePoints(points, sort, dir);
  const paged = paginate(sorted, page, PRACTICE_PAGE_SIZE);
  const columns = COLUMNS.filter(
    (column) => !points.every((point) => column.isEmpty(point)),
  );

  const pageIds = paged.items.map((point) => point.id);
  const checkedOnPage = pageIds.filter((id) => checkedIds.has(id)).length;
  const allOnPageChecked =
    pageIds.length > 0 && checkedOnPage === pageIds.length;

  // Bring the selected row into view when the selection comes from
  // elsewhere (a pin on the map) or the page turns to it.
  useEffect(() => {
    if (!selectedId) return;

    rootRef.current
      ?.querySelector(`[data-row-id="${CSS.escape(selectedId)}"]`)
      ?.scrollIntoView({ block: 'nearest' });
  }, [selectedId, paged.page]);

  function toggleRow(id: string) {
    const next = new Set(checkedIds);

    if (!next.delete(id)) next.add(id);

    onCheckedChange(next);
  }

  function togglePage() {
    const next = new Set(checkedIds);

    for (const id of pageIds) {
      if (allOnPageChecked) next.delete(id);
      else next.add(id);
    }

    onCheckedChange(next);
  }

  function changeSort(column: PracticeSortColumn) {
    onSortChange(column, column === sort && dir === 'asc' ? 'desc' : 'asc');
  }

  return (
    <div
      ref={rootRef}
      aria-busy={pending}
      className={cn('@container flex min-h-0 min-w-0 flex-col', className)}
      data-test={'practice-results-table'}
    >
      {checkedIds.size > 0 ? (
        <div
          role={'region'}
          aria-label={t('practices:selection.regionLabel')}
          className={
            'bg-muted flex min-h-12 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2 text-sm'
          }
          data-test={'practice-selection-bar'}
        >
          <span className={'font-semibold tabular-nums'} aria-live={'polite'}>
            <Trans
              i18nKey={'practices:selection.count'}
              count={checkedIds.size}
              values={{ formatted: formatNumber(checkedIds.size) }}
            />
          </span>

          <Button
            variant={'ghost'}
            size={'sm'}
            className={'hover:bg-background h-7 px-2'}
            onClick={() => onCheckedChange(new Set())}
            data-test={'practice-selection-clear'}
          >
            <Trans i18nKey={'practices:selection.clear'} />
          </Button>

          {bulkActions ? bulkActions([...checkedIds]) : null}
        </div>
      ) : null}

      {points.length === 0 ? (
        <div
          className={
            'text-muted-foreground flex flex-1 flex-col items-center justify-center gap-3 px-6 py-12 text-center text-sm'
          }
          data-test={'practice-table-empty'}
        >
          {empty}
        </div>
      ) : (
        <>
          <Table className={'border-separate border-spacing-0'}>
            <TableHeader>
              <TableRow className={'hover:bg-transparent'}>
                <TableHead className={cn(HEAD_CELL, 'w-12 pr-0')}>
                  <Checkbox
                    checked={
                      allOnPageChecked
                        ? true
                        : checkedOnPage > 0
                          ? 'indeterminate'
                          : false
                    }
                    onCheckedChange={togglePage}
                    aria-label={t('practices:table.selectPage')}
                    data-test={'practice-table-select-page'}
                  />
                </TableHead>

                {columns.map((column) => {
                  const active = column.id === sort;

                  return (
                    <TableHead
                      key={column.id}
                      aria-sort={
                        active
                          ? dir === 'asc'
                            ? 'ascending'
                            : 'descending'
                          : 'none'
                      }
                      className={cn(
                        HEAD_CELL,
                        column.visibility,
                        column.cellClassName,
                      )}
                    >
                      <button
                        type={'button'}
                        onClick={() => changeSort(column.id)}
                        className={
                          'hover:text-primary focus-visible:ring-ring inline-flex cursor-pointer items-center gap-1 rounded-md font-semibold transition-colors focus-visible:ring-1 focus-visible:outline-hidden'
                        }
                        data-test={`practice-table-sort-${column.id}`}
                      >
                        <Trans i18nKey={column.labelKey} />

                        <HugeiconsIcon
                          icon={
                            active
                              ? dir === 'asc'
                                ? ArrowUp02Icon
                                : ArrowDown02Icon
                              : ArrowUpDownIcon
                          }
                          size={14}
                          strokeWidth={2}
                          className={cn(
                            'shrink-0',
                            !active && 'text-muted-foreground',
                          )}
                        />
                      </button>
                    </TableHead>
                  );
                })}
              </TableRow>
            </TableHeader>

            <TableBody>
              {paged.items.map((point) => {
                const selected = point.id === selectedId;

                return (
                  <TableRow
                    key={point.id}
                    data-row-id={point.id}
                    data-state={selected ? 'selected' : undefined}
                    aria-current={selected ? 'true' : undefined}
                    onClick={() => onSelect(point.id)}
                    className={'cursor-pointer scroll-mt-10'}
                    data-test={'practice-table-row'}
                  >
                    <TableCell
                      className={cn(BODY_CELL, 'w-12 pr-0')}
                      onClick={(event) => event.stopPropagation()}
                    >
                      <Checkbox
                        checked={checkedIds.has(point.id)}
                        onCheckedChange={() => toggleRow(point.id)}
                        aria-label={t('practices:table.selectRow', {
                          name: point.name,
                        })}
                        data-test={'practice-table-select-row'}
                      />
                    </TableCell>

                    {columns.map((column) => (
                      <TableCell
                        key={column.id}
                        className={cn(
                          BODY_CELL,
                          column.visibility,
                          column.cellClassName,
                        )}
                      >
                        {/* An unknown value leaves the cell blank. */}
                        {column.render(point)}
                      </TableCell>
                    ))}
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          <div
            className={
              'flex h-12 shrink-0 items-center justify-between gap-3 border-t px-4 text-sm'
            }
            data-test={'practice-table-pagination'}
          >
            <p
              className={'text-muted-foreground min-w-0 truncate tabular-nums'}
              data-test={'practice-table-range'}
            >
              <Trans
                i18nKey={'practices:pagination.range'}
                values={{
                  from: formatNumber(paged.from),
                  to: formatNumber(paged.to),
                  total: formatNumber(paged.total),
                }}
              />
            </p>

            <div className={'flex shrink-0 items-center gap-2'}>
              <Button
                variant={'outline'}
                size={'icon'}
                shape={'pill'}
                className={'h-8 w-8'}
                disabled={paged.page <= 1}
                onClick={() => onPageChange(paged.page - 1)}
                aria-label={t('practices:pagination.previous')}
                data-test={'practice-table-previous'}
              >
                <HugeiconsIcon
                  icon={ArrowLeft01Icon}
                  size={16}
                  strokeWidth={2}
                />
              </Button>

              <span
                className={'whitespace-nowrap tabular-nums'}
                data-test={'practice-table-page'}
              >
                <Trans
                  i18nKey={'practices:pagination.page'}
                  values={{
                    page: formatNumber(paged.page),
                    pageCount: formatNumber(paged.pageCount),
                  }}
                />
              </span>

              <Button
                variant={'outline'}
                size={'icon'}
                shape={'pill'}
                className={'h-8 w-8'}
                disabled={paged.page >= paged.pageCount}
                onClick={() => onPageChange(paged.page + 1)}
                aria-label={t('practices:pagination.next')}
                data-test={'practice-table-next'}
              >
                <HugeiconsIcon
                  icon={ArrowRight01Icon}
                  size={16}
                  strokeWidth={2}
                />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
