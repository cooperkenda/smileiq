import * as React from 'react';

import { HugeiconsIcon, type IconSvgElement } from '@hugeicons/react';

import { cn } from '@kit/ui/utils';

import {
  SUMMARY_TILE_COLUMNS,
  type SummaryTileColumns,
} from './summary-tiles-skeleton';

export type SummaryTone = 'default' | 'warning' | 'destructive';

export interface SummaryTilePart {
  value: number;
  label: string;
  tone: SummaryTone;
}

const TONE: Record<SummaryTone, string> = {
  default: 'text-foreground',
  warning: 'text-warning',
  destructive: 'text-destructive',
};

const NUMBER = new Intl.NumberFormat('en-US');

/** One tile of the summary row, as the host resolved it (icon, pressed
 * state and click already decided). */
export interface SummaryTileView {
  key: string;
  label: string;
  icon: IconSvgElement;
  /** The numbers shown large; one for most tiles, two for a split. */
  parts: SummaryTilePart[];
  /** Small text on the number's line, after it ("38 active"); null renders nothing. */
  note: string | null;
  /** The tile's slice is in force (drawn with the brand border, `aria-pressed`). */
  active: boolean;
  /** Omitted: a plain count with nothing to press, drawn as a card, not a
   * button. */
  onSelect?: () => void;
}

/**
 * The summary tile row above a list: each tile a button with the muted
 * label (its 16px glyph inline before it, no icon tile) over the large
 * number, pressed while its slice is in force. It scrolls away above the
 * sticky toolbar. `SummaryTilesSkeleton` mirrors the tile dimensions; keep
 * them in sync.
 */
export function SummaryTiles({
  tiles,
  columns = 3,
}: {
  tiles: SummaryTileView[];
  /** Tiles per row from `sm`. */
  columns?: SummaryTileColumns;
}) {
  return (
    <div
      className={cn(
        'mb-4 grid grid-cols-1 gap-4',
        SUMMARY_TILE_COLUMNS[columns],
      )}
    >
      {tiles.map((tile) => {
        const Tile = tile.onSelect ? 'button' : 'div';
        return (
          <Tile
            key={tile.key}
            data-test={`summary-tile-${tile.key}`}
            {...(tile.onSelect
              ? {
                  type: 'button' as const,
                  'aria-pressed': tile.active,
                  onClick: tile.onSelect,
                }
              : {})}
            className={cn(
              'bg-card shadow-card flex items-center rounded-lg border p-4 text-left',
              tile.onSelect &&
                'cursor-pointer transition-shadow hover:shadow-md',
              tile.active && 'border-brand-primary',
            )}
          >
            {/* No icon tile: the glyph rides inline before the label, muted
              and decorative. The text block keeps its 48px (label 20 +
              number 28), so the tile height is unchanged. */}
            <span className="flex min-w-0 flex-col">
              <span className="text-muted-foreground flex items-center gap-2 text-sm leading-5 font-semibold">
                <HugeiconsIcon
                  icon={tile.icon}
                  size={16}
                  strokeWidth={1.5}
                  className="shrink-0"
                />
                <span className="truncate">{tile.label}</span>
              </span>
              <span className="flex items-baseline gap-2">
                {tile.parts.map((part) => (
                  <span
                    key={part.label}
                    className="flex items-baseline gap-1.5 not-first:ml-2"
                  >
                    <span
                      className={cn(
                        'text-2xl leading-7 font-semibold tabular-nums',
                        TONE[part.tone],
                      )}
                    >
                      {NUMBER.format(part.value)}
                    </span>
                    {tile.parts.length > 1 ? (
                      <span className="text-muted-foreground text-sm">
                        {part.label}
                      </span>
                    ) : null}
                  </span>
                ))}
                {tile.note ? (
                  <span className="text-muted-foreground text-sm">
                    {tile.note}
                  </span>
                ) : null}
              </span>
            </span>
          </Tile>
        );
      })}
    </div>
  );
}
