import {
  type RefCallback,
  useCallback,
  useState,
  useSyncExternalStore,
} from 'react';

import type {
  ExplorerView,
  PracticesMapProps,
} from '~/(site)/practices/_lib/practice-point';

/**
 * The numbers behind the explorer's layout: where the breakpoints are, which
 * view a screen gets, and how much of the map the floating pieces cover.
 */

type MapInset = NonNullable<PracticesMapProps['inset']>;

/** From here up the rail sits beside the results (Tailwind `md`). */
export const EXPLORER_DESKTOP_QUERY = '(min-width: 768px)';

/** From here up there is room for table and map side by side (`lg`). */
export const EXPLORER_SPLIT_QUERY = '(min-width: 1024px)';

/** The stats strip with its legend showing, with its margin. */
const STRIP_COVER = 88;
/** The stats strip on a phone, where it is the count alone. */
const PHONE_STRIP_COVER = 56;
/** A typical preview sheet on a phone, until the real one is measured. */
const SHEET_HEIGHT_ESTIMATE = 300;
/** The preview drawer (`w-96`), until the real one is measured. */
const DRAWER_WIDTH_ESTIMATE = 384;
/**
 * Gap between the overlays and the map's edges: the `3` in `top-3`,
 * `left-3` and `right-3`.
 */
export const OVERLAY_MARGIN = 12;
/**
 * How far the preview drawer stands off the map's right edge (`right-15`),
 * which keeps the map's own control column (bottom right) uncovered.
 */
export const DRAWER_MAP_OFFSET = 60;
/**
 * The least map left uncovered along an axis. The map adds its own margins
 * on top of the inset, and an inset that leaves it nothing breaks its fit,
 * so a cover is trimmed to keep this much.
 */
const MIN_CLEAR_MAP = 240;

/**
 * The view to draw. Nothing chosen is split where there is room and the
 * table where there is not; split itself falls back to the table on a
 * narrow screen, which shows one view at a time.
 */
export function resolveExplorerView(
  view: ExplorerView | null,
  roomForSplit: boolean,
): ExplorerView {
  if (view === null || view === 'split') {
    return roomForSplit ? 'split' : 'table';
  }

  return view;
}

/**
 * The part of the map hidden under the explorer's overlays, for
 * `PracticesMap`: only what they cover, since the map adds its own margins.
 * The search panel and toolbar cover the top, the stats strip the bottom,
 * and the open preview the right edge as a drawer (standing off the edge
 * by `DRAWER_MAP_OFFSET`) or the bottom as a sheet on a phone.
 *
 * Sizes are the measured ones, 0 when not measured yet.
 */
export function explorerMapInset({
  desktop,
  overlayHeight,
  previewOpen,
  previewWidth,
  previewHeight,
  mapWidth,
  mapHeight,
}: {
  desktop: boolean;
  /** Height of the floating search panel and toolbar column at the top. */
  overlayHeight: number;
  previewOpen: boolean;
  previewWidth: number;
  previewHeight: number;
  mapWidth: number;
  mapHeight: number;
}): MapInset {
  // Before the map is measured there is nothing to trim against.
  const trim = (cover: number, size: number) =>
    size > 0 ? Math.max(0, Math.min(cover, size - MIN_CLEAR_MAP)) : cover;

  const top = overlayHeight > 0 ? overlayHeight + OVERLAY_MARGIN : 0;

  if (!desktop) {
    const sheet = previewOpen ? previewHeight || SHEET_HEIGHT_ESTIMATE : 0;
    const bottom = Math.max(PHONE_STRIP_COVER, sheet);

    return {
      top: trim(top, mapHeight - bottom),
      right: 0,
      bottom: trim(bottom, mapHeight),
      left: 0,
    };
  }

  const drawer = previewOpen
    ? (previewWidth || DRAWER_WIDTH_ESTIMATE) + DRAWER_MAP_OFFSET
    : 0;

  return {
    top: trim(top, mapHeight - STRIP_COVER),
    right: trim(drawer, mapWidth),
    bottom: trim(STRIP_COVER, mapHeight),
    left: 0,
  };
}

/**
 * Whether a media query matches. The server and the first client render use
 * `serverValue`; the real answer follows right after hydration.
 */
export function useMediaQuery(query: string, serverValue: boolean): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const list = window.matchMedia(query);

      list.addEventListener('change', onChange);

      return () => list.removeEventListener('change', onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => serverValue,
  );
}

interface Size {
  width: number;
  height: number;
}

const UNMEASURED: Size = { width: 0, height: 0 };

/**
 * The rendered size of an element, kept up to date as it resizes. Attach the
 * returned ref; the size is 0 by 0 until the element has been measured and
 * keeps its last value after the element goes away.
 */
export function useMeasuredSize(): [RefCallback<HTMLElement>, Size] {
  const [size, setSize] = useState(UNMEASURED);

  const ref = useCallback((node: HTMLElement | null) => {
    if (!node) return;

    const observer = new ResizeObserver(() => {
      const width = node.offsetWidth;
      const height = node.offsetHeight;

      setSize((current) =>
        current.width === width && current.height === height
          ? current
          : { width, height },
      );
    });

    observer.observe(node);

    return () => observer.disconnect();
  }, []);

  return [ref, size];
}
