import { Skeleton } from '@kit/ui/skeleton';
import { cn } from '@kit/ui/utils';

/** The tile row's columns from `sm` (three by default; four on the Dev
 * Tracker), shared with `SummaryTiles`. */
export const SUMMARY_TILE_COLUMNS = {
  2: 'sm:grid-cols-2',
  3: 'sm:grid-cols-3',
  4: 'sm:grid-cols-2 lg:grid-cols-4',
} as const;

export type SummaryTileColumns = keyof typeof SUMMARY_TILE_COLUMNS;

/**
 * The summary tile row while the counts stream in: the same box as
 * `SummaryTiles` (p-4 around a 48px text block: the label line with its
 * inline 16px glyph, 20px, over the number, 28px; no icon tile), so nothing
 * shifts when the live tiles replace it. Hook-free, so the route
 * `loading.tsx` files and the Suspense fallbacks share it.
 */
export function SummaryTilesSkeleton({
  columns = 3,
}: {
  columns?: SummaryTileColumns;
} = {}) {
  return (
    <div
      className={cn('grid grid-cols-1 gap-4', SUMMARY_TILE_COLUMNS[columns])}
    >
      {Array.from({ length: columns }, (_, i) => i).map((i) => (
        <div
          key={i}
          className="bg-card shadow-card flex items-center rounded-lg border p-4"
        >
          <div className="flex flex-col">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-7 w-16" />
          </div>
        </div>
      ))}
    </div>
  );
}
