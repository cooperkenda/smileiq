'use client';

import {
  type ReactNode,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  useTransition,
} from 'react';

import { usePathname, useRouter } from 'next/navigation';

import { Search01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { toast } from '@kit/ui/sonner';
import { Switch } from '@kit/ui/switch';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import {
  EMPTY_PRACTICE_FILTERS,
  buildExplorerParams,
  buildPracticeFilterParams,
  countActiveFilters,
} from '~/(site)/practices/_lib/practice-filters';
import {
  type ExplorerView,
  type ExplorerViewState,
  type MapBounds,
  PRACTICE_PAGE_SIZE,
  type PracticeFacets,
  type PracticeFilters,
  type PracticePoint,
  type PracticePointsResult,
  type PracticeSortColumn,
  type PracticesMapLabels,
  type SortDirection,
} from '~/(site)/practices/_lib/practice-point';
import { sortPracticePoints } from '~/(site)/practices/_lib/practice-table';
import {
  pointsInBounds,
  summarizeOwnership,
  toMappedPoints,
} from '~/(site)/practices/_lib/viewport';
import { formatNumber } from '~/lib/format';

import { ExplorerFilterSheet } from './explorer-filter-sheet';
import { ExplorerFiltersButton, ExplorerHeader } from './explorer-header';
import {
  EXPLORER_DESKTOP_QUERY,
  EXPLORER_SPLIT_QUERY,
  explorerMapInset,
  resolveExplorerView,
  useMeasuredSize,
  useMediaQuery,
} from './explorer-layout';
import {
  ExplorerMapToolbar,
  ExplorerSearchPanel,
} from './explorer-map-overlays';
import { ExplorerResultsActions } from './explorer-results-actions';
import { ExplorerViewSwitch } from './explorer-view-switch';
import { PracticeFilterChips } from './practice-filter-chips';
import { PracticeFilterControls } from './practice-filter-controls';
import { PracticePreviewCard } from './practice-preview-card';
import { PracticeResultsTable } from './practice-results-table';
import { PracticeSearchInput } from './practice-search-input';
import { PracticesMap } from './practices-map';
import { ViewportStats } from './viewport-stats';

/** Typing settles for this long before the search reaches the URL. */
const SEARCH_DEBOUNCE_MS = 300;

const NO_IDS: ReadonlySet<string> = new Set();

function filtersKey(filters: PracticeFilters): string {
  return buildPracticeFilterParams(filters).toString();
}

function sameFilters(a: PracticeFilters, b: PracticeFilters): boolean {
  return filtersKey(a) === filtersKey(b);
}

function withId(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  return new Set(ids).add(id);
}

function withoutId(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);

  next.delete(id);

  return next;
}

export interface PracticesExplorerProps {
  /** The practices matching `filters`, loaded on the server. */
  result: PracticePointsResult;
  /** Counts for the filter rail. */
  facets: PracticeFacets;
  /** The filters the server parsed from the URL for this render. */
  filters: PracticeFilters;
  /** How the results are shown, as the server parsed it from the URL. */
  viewState: ExplorerViewState;
  /** Actions for the ticked rows, drawn in the table's selection bar. */
  bulkActions?: (ids: string[]) => ReactNode;
  /**
   * "Save results to a list": drawn as given in the results actions, with
   * the ticked rows' ids or else the shown results' (at most 500).
   */
  saveResultsAction?: (ids: string[]) => ReactNode;
  /** The preview's lead action ("Save lead") for one practice. */
  previewActions?: (point: PracticePoint) => ReactNode;
  /**
   * Saves one practice from its pin's "+". Without it the pins have no
   * quick save.
   */
  onQuickSave?: (practiceId: string) => Promise<{ ok: boolean }>;
  /** Practices already in one of the user's lists. */
  initialSavedIds?: string[];
}

/**
 * The practices explorer: a header row (title, counts, search), the filter
 * rail on the left and the results on the right as a table, a map or both
 * side by side, with a preview drawer over them. The only file that knows
 * this layout.
 *
 * State lives in two places. Filters are in the URL: a change replaces the
 * URL and the server sends new points and counts. How the results are shown
 * (view, sort, page, the open preview, the map area toggle) is local state
 * mirrored to the URL without a round trip, so any link restores the same
 * screen. Map bounds, ticked rows and open panels are local only.
 */
export function PracticesExplorer({
  result,
  facets,
  filters,
  viewState: urlViewState,
  bulkActions,
  saveResultsAction,
  previewActions,
  onQuickSave,
  initialSavedIds,
}: PracticesExplorerProps) {
  const { t } = useTranslation('practices');
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();
  const railId = useId();

  // The filters last asked for. Ahead of `filters` while the server works,
  // so the controls answer at once.
  const [requested, setRequested] = useState(filters);
  const [query, setQuery] = useState(filters.q);
  const [seenFilters, setSeenFilters] = useState(filters);
  const [viewState, setViewState] = useState(urlViewState);
  const [seenPoints, setSeenPoints] = useState(result.points);

  const [checkedIds, setCheckedIds] = useState<ReadonlySet<string>>(NO_IDS);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [railOpen, setRailOpen] = useState(true);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [savedIds, setSavedIds] = useState<ReadonlySet<string>>(
    () => new Set(initialSavedIds ?? []),
  );
  const [savingIds, setSavingIds] = useState<ReadonlySet<string>>(NO_IDS);

  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const desktop = useMediaQuery(EXPLORER_DESKTOP_QUERY, true);
  const roomForSplit = useMediaQuery(EXPLORER_SPLIT_QUERY, true);
  const [overlayRef, overlaySize] = useMeasuredSize();
  const [drawerRef, drawerSize] = useMeasuredSize();
  const [mapAreaRef, mapAreaSize] = useMeasuredSize();

  // The URL changed without this component asking (a header link): follow
  // it, view state included.
  if (seenFilters !== filters) {
    setSeenFilters(filters);

    if (!isPending && !sameFilters(filters, requested)) {
      setRequested(filters);
      setQuery(filters.q);
      setViewState(urlViewState);
      setCheckedIds(NO_IDS);
    }
  }

  const { points } = result;

  // New results: a preview of a practice that is no longer among them
  // closes, and so leaves the URL.
  if (seenPoints !== points) {
    setSeenPoints(points);

    const selectedId = viewState.selected;

    if (selectedId && !points.some((point) => point.id === selectedId)) {
      setViewState((current) => ({ ...current, selected: null }));
    }
  }

  const view = resolveExplorerView(viewState.view, roomForSplit);
  const showTable = view !== 'map';
  const showMap = view !== 'table';

  // Memoised by hand: the map compares `points` by identity, and a pan
  // should not rebuild what only depends on the loaded points.
  const mapped = useMemo(() => toMappedPoints(points), [points]);

  // Until the map reports its bounds, everything mapped counts as in view.
  const inView = useMemo(
    () => (bounds ? pointsInBounds(mapped, bounds) : mapped),
    [mapped, bounds],
  );
  const summary = useMemo(() => summarizeOwnership(inView), [inView]);

  const areaActive = viewState.area && showMap;
  const listRows = areaActive ? inView : points;
  const sortedRows = useMemo(
    () => sortPracticePoints(listRows, viewState.sort, viewState.dir),
    [listRows, viewState.sort, viewState.dir],
  );
  const pageCount = Math.max(
    1,
    Math.ceil(sortedRows.length / PRACTICE_PAGE_SIZE),
  );
  const page = Math.min(viewState.page, pageCount);

  const selected = viewState.selected
    ? (points.find((point) => point.id === viewState.selected) ?? null)
    : null;

  const activeFilterCount = countActiveFilters(requested);
  const hasCriteria = activeFilterCount > 0 || requested.q !== '';

  const inset = explorerMapInset({
    desktop,
    overlayHeight: overlaySize.height,
    previewOpen: selected !== null,
    previewWidth: drawerSize.width,
    previewHeight: drawerSize.height,
    mapWidth: mapAreaSize.width,
    mapHeight: mapAreaSize.height,
  });

  const mapLabels: PracticesMapLabels = {
    myLocation: t('practices:map.myLocation'),
    yourLocation: t('practices:map.yourLocation'),
    satellite: t('practices:map.satellite'),
    zoomIn: t('practices:map.zoomIn'),
    zoomOut: t('practices:map.zoomOut'),
    locationBlocked: t('practices:map.locationBlocked'),
    locationTimeout: t('practices:map.locationTimeout'),
    locationUnavailable: t('practices:map.locationUnavailable'),
    locationUnsupported: t('practices:map.locationUnsupported'),
    clusterLabel: (count) =>
      t('practices:map.cluster', { count, formatted: formatNumber(count) }),
    quickSave: (name) => t('practices:map.quickSave', { name }),
    quickSaved: (name) => t('practices:map.quickSaved', { name }),
  };

  // What the URL should say about the screen: the requested filters and
  // the view state as drawn (the page clamped, a vanished preview dropped).
  const urlSearch = buildExplorerParams(requested, {
    ...viewState,
    page,
    selected: selected?.id ?? null,
  }).toString();

  // Mirror the view state to the URL without a server round trip. Not while
  // a filter change is on its way: the router treats a history write as a
  // navigation and would drop the one in flight. The effect runs again
  // once it lands.
  useEffect(() => {
    if (isPending) return;

    const url = new URL(window.location.href);

    if (url.search.replace(/^\?/, '') === urlSearch) return;

    url.search = urlSearch;
    window.history.replaceState(null, '', url);
  }, [urlSearch, isPending]);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  function updateView(patch: Partial<ExplorerViewState>) {
    setViewState((current) => ({ ...current, ...patch }));
  }

  function cancelDebounce() {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
  }

  /**
   * Write a filter set to the URL; the server answers with new points and
   * counts. Back to the first page, and no row stays ticked.
   */
  function commit(next: PracticeFilters) {
    if (sameFilters(next, requested)) return;

    setRequested(next);
    setCheckedIds(NO_IDS);
    updateView({ page: 1 });

    const search = buildExplorerParams(next, {
      ...viewState,
      page: 1,
      selected: selected?.id ?? null,
    }).toString();

    startTransition(() => {
      router.replace(search ? `${pathname}?${search}` : pathname, {
        scroll: false,
      });
    });
  }

  function handleQueryChange(value: string) {
    setQuery(value);
    cancelDebounce();

    const next = { ...requested, q: value.trim() };

    // Clearing the box is a decision, not typing: no need to wait.
    if (value === '') {
      commit(next);
      return;
    }

    debounceRef.current = setTimeout(() => {
      debounceRef.current = null;
      commit(next);
    }, SEARCH_DEBOUNCE_MS);
  }

  function handleFiltersChange(next: PracticeFilters) {
    // Text still waiting on the debounce goes along with the change.
    cancelDebounce();
    commit({ ...next, q: query.trim() });
  }

  function clearEverything() {
    cancelDebounce();
    setQuery('');
    commit({ ...EMPTY_PRACTICE_FILTERS });
  }

  function openPreview(id: string | null) {
    updateView({ selected: id });
  }

  /** A pin was clicked: open it, and turn the table to its row. */
  function selectFromMap(id: string | null) {
    if (!id) {
      openPreview(null);
      return;
    }

    const index = sortedRows.findIndex((point) => point.id === id);

    updateView({
      selected: id,
      ...(showTable && index >= 0
        ? { page: Math.floor(index / PRACTICE_PAGE_SIZE) + 1 }
        : {}),
    });
  }

  function changeView(next: ExplorerView) {
    updateView({ view: next });
  }

  function changeSort(sort: PracticeSortColumn, dir: SortDirection) {
    updateView({ sort, dir, page: 1 });
  }

  function toggleFilters() {
    if (desktop && view !== 'map') {
      setRailOpen((open) => !open);
    } else {
      setSheetOpen(true);
    }
  }

  async function quickSave(id: string) {
    if (!onQuickSave || savingIds.has(id) || savedIds.has(id)) return;

    setSavingIds((current) => withId(current, id));

    try {
      const outcome = await onQuickSave(id);

      if (outcome.ok) {
        setSavedIds((current) => withId(current, id));
      } else {
        toast.error(t('practices:map.quickSaveFailed'));
      }
    } catch (error) {
      toast.error(
        error instanceof Error && error.message
          ? error.message
          : t('practices:map.quickSaveFailed'),
      );
    } finally {
      setSavingIds((current) => withoutId(current, id));
    }
  }

  const resultsActions = (
    <ExplorerResultsActions
      results={sortedRows}
      checkedIds={checkedIds}
      saveResultsAction={saveResultsAction}
      compact={showMap || !desktop}
    />
  );

  const searchInput = (
    <PracticeSearchInput
      value={query}
      onChange={handleQueryChange}
      pending={isPending}
    />
  );

  const noMatches = (
    <div className={'flex flex-col items-center gap-3'}>
      <HugeiconsIcon
        icon={Search01Icon}
        size={24}
        strokeWidth={1.5}
        className={'text-muted-foreground'}
      />

      <p className={'text-foreground text-sm font-medium'}>
        <Trans i18nKey={'practices:notices.noMatches'} />
      </p>

      {hasCriteria ? (
        <Button
          variant={'outline'}
          size={'sm'}
          shape={'pill'}
          className={'h-8 px-3 text-sm font-medium'}
          onClick={clearEverything}
          data-test={'practices-clear-everything'}
        >
          <Trans i18nKey={'practices:notices.clearFilters'} />
        </Button>
      ) : null}
    </div>
  );

  const formattedList = formatNumber(listRows.length);

  return (
    <div
      className={
        'bg-background flex h-[calc(100dvh-var(--site-header-h,3.5rem))] flex-col overflow-hidden'
      }
      data-test={'practices-explorer'}
      data-view={view}
    >
      <ExplorerHeader
        total={result.total}
        search={view === 'map' ? undefined : searchInput}
        filtersButton={
          view === 'map' ? undefined : (
            <ExplorerFiltersButton
              activeCount={activeFilterCount}
              expanded={desktop ? railOpen : sheetOpen}
              controls={desktop ? railId : undefined}
              railMode={desktop}
              onClick={toggleFilters}
            />
          )
        }
        tools={
          view === 'table' ? (
            <>
              {resultsActions}

              <ExplorerViewSwitch
                value={view}
                onChange={changeView}
                allowSplit={roomForSplit}
                compact={!desktop}
              />
            </>
          ) : undefined
        }
      />

      <div className={'flex min-h-0 flex-1'}>
        {railOpen && view !== 'map' ? (
          <aside
            id={railId}
            aria-label={t('practices:filters.groupLabel')}
            className={'hidden w-72 shrink-0 overflow-y-auto border-r md:block'}
            data-test={'practices-filter-rail'}
          >
            <PracticeFilterControls
              filters={requested}
              facets={facets}
              onChange={handleFiltersChange}
              pending={isPending}
            />
          </aside>
        ) : null}

        <section
          aria-label={t('practices:results.regionLabel')}
          className={'relative flex min-w-0 flex-1 flex-col'}
        >
          {/* What the list holds, the filters in force, the area toggle. */}
          <div
            className={
              'flex min-h-11 shrink-0 flex-wrap items-center gap-x-4 gap-y-2 border-b px-4 py-2'
            }
            data-test={'practices-results-bar'}
          >
            <p
              aria-live={'polite'}
              className={'text-muted-foreground text-sm tabular-nums'}
              data-test={'practices-results-count'}
            >
              {areaActive ? (
                <Trans
                  i18nKey={'practices:results.inArea'}
                  count={listRows.length}
                  values={{ formatted: formattedList }}
                />
              ) : showMap ? (
                <Trans
                  i18nKey={'practices:results.countMapped'}
                  count={points.length}
                  values={{
                    formatted: formattedList,
                    mapped: formatNumber(mapped.length),
                  }}
                />
              ) : (
                <Trans
                  i18nKey={'practices:results.count'}
                  count={points.length}
                  values={{ formatted: formattedList }}
                />
              )}
            </p>

            {result.capped ? (
              <p className={'text-sm'} data-test={'practices-capped'}>
                <Trans
                  i18nKey={'practices:notices.capped'}
                  values={{
                    shown: formatNumber(points.length),
                    total: formatNumber(result.total),
                  }}
                />
              </p>
            ) : null}

            <PracticeFilterChips
              filters={requested}
              facets={facets}
              onChange={handleFiltersChange}
            />

            {showMap ? (
              <label
                className={
                  'ml-auto flex cursor-pointer items-center gap-2 text-sm'
                }
                data-test={'practices-area-toggle'}
              >
                <Switch
                  checked={viewState.area}
                  onCheckedChange={(area) => updateView({ area, page: 1 })}
                />

                <Trans i18nKey={'practices:results.areaToggle'} />
              </label>
            ) : null}
          </div>

          <div className={'relative flex min-h-0 flex-1'}>
            {showTable ? (
              <PracticeResultsTable
                points={sortedRows}
                sort={viewState.sort}
                dir={viewState.dir}
                page={page}
                selectedId={selected?.id ?? null}
                checkedIds={checkedIds}
                onSortChange={changeSort}
                onPageChange={(next) => updateView({ page: next })}
                onSelect={openPreview}
                onCheckedChange={setCheckedIds}
                bulkActions={bulkActions}
                pending={isPending}
                empty={
                  points.length === 0 ? (
                    noMatches
                  ) : (
                    <p>
                      <Trans i18nKey={'practices:results.emptyArea'} />
                    </p>
                  )
                }
                className={cn(
                  'min-h-0',
                  view === 'split'
                    ? 'w-[55%] shrink-0 border-r xl:w-1/2'
                    : 'flex-1',
                )}
              />
            ) : null}

            {showMap ? (
              <div
                ref={mapAreaRef}
                role={'region'}
                aria-label={t('practices:map.regionLabel')}
                className={'bg-muted relative min-w-0 flex-1'}
                data-test={'practices-map'}
              >
                <PracticesMap
                  points={mapped}
                  selectedId={selected?.id ?? null}
                  onSelect={selectFromMap}
                  onBoundsChange={setBounds}
                  labels={mapLabels}
                  inset={inset}
                  onQuickSave={onQuickSave ? quickSave : undefined}
                  savedIds={savedIds}
                  savingIds={savingIds}
                />

                {/* The search panel (map view) and the toolbar: side by
                    side from `md`, stacked on a phone. */}
                <div
                  ref={overlayRef}
                  className={cn(
                    'pointer-events-none absolute inset-x-3 top-3 z-20 flex flex-col items-end gap-2 md:flex-row md:items-start',
                    view === 'map' ? 'md:justify-between' : 'md:justify-end',
                  )}
                >
                  {view === 'map' ? (
                    <ExplorerSearchPanel
                      query={query}
                      onQueryChange={handleQueryChange}
                      pending={isPending}
                      activeFilterCount={activeFilterCount}
                      filtersExpanded={sheetOpen}
                      onOpenFilters={() => setSheetOpen(true)}
                      listCount={listRows.length}
                      onShowList={() =>
                        changeView(roomForSplit ? 'split' : 'table')
                      }
                      className={'pointer-events-auto w-full md:w-88'}
                    />
                  ) : null}

                  <ExplorerMapToolbar
                    view={view}
                    onViewChange={changeView}
                    allowSplit={roomForSplit}
                    actions={resultsActions}
                    className={'pointer-events-auto'}
                  />
                </div>

                {points.length === 0 || mapped.length === 0 ? (
                  <div
                    className={
                      'pointer-events-none absolute inset-0 z-10 flex items-center justify-center p-6'
                    }
                  >
                    <div
                      className={
                        'bg-card shadow-card pointer-events-auto flex max-w-sm flex-col items-center gap-3 rounded-lg border px-5 py-4 text-center text-sm'
                      }
                      data-test={'practices-map-notice'}
                    >
                      {points.length === 0 ? (
                        noMatches
                      ) : (
                        <>
                          <p>
                            <Trans
                              i18nKey={'practices:notices.noneMapped'}
                              count={points.length}
                              values={{
                                formatted: formatNumber(points.length),
                              }}
                            />
                          </p>

                          {view === 'map' ? (
                            <Button
                              variant={'outline'}
                              size={'sm'}
                              shape={'pill'}
                              className={'h-8 px-3 text-sm font-medium'}
                              onClick={() => changeView('table')}
                              data-test={'practices-open-unmapped'}
                            >
                              <Trans
                                i18nKey={'practices:notices.openUnmapped'}
                              />
                            </Button>
                          ) : null}
                        </>
                      )}
                    </div>
                  </div>
                ) : null}

                {/* Stats strip, centred in the map left clear of the map's
                    control column (bottom right) and an open drawer. */}
                {mapped.length > 0 && (desktop || !selected) ? (
                  <div
                    className={
                      'pointer-events-none absolute bottom-3 left-3 z-10'
                    }
                    style={{
                      right: desktop ? Math.max(60, inset.right + 12) : 60,
                    }}
                  >
                    <ViewportStats
                      summary={summary}
                      hint={<Trans i18nKey={'practices:stats.zoomOut'} />}
                    />
                  </div>
                ) : null}
              </div>
            ) : null}

            {selected ? (
              <div
                ref={drawerRef}
                className={cn(
                  'animate-in absolute inset-x-0 bottom-0 z-30 flex max-h-[75%] flex-col duration-200',
                  'slide-in-from-bottom md:slide-in-from-right md:inset-x-auto md:bottom-auto md:w-96 md:max-w-[calc(100%-1.5rem)]',
                  showMap
                    ? 'md:top-17 md:right-15 md:max-h-[calc(100%-5.25rem)]'
                    : 'md:top-3 md:right-3 md:max-h-[calc(100%-1.5rem)]',
                )}
                data-test={'practice-preview-drawer'}
              >
                <PracticePreviewCard
                  key={selected.id}
                  point={selected}
                  onClose={() => openPreview(null)}
                  actions={previewActions?.(selected)}
                  className={
                    'min-h-0 overflow-y-auto rounded-b-none border-x-0 border-b-0 md:rounded-lg md:border'
                  }
                />
              </div>
            ) : null}
          </div>
        </section>
      </div>

      <ExplorerFilterSheet
        open={sheetOpen}
        onOpenChange={setSheetOpen}
        filters={requested}
        facets={facets}
        onChange={handleFiltersChange}
        pending={isPending}
        resultCount={points.length}
      />
    </div>
  );
}
