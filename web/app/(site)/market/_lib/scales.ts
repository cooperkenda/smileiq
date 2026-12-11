import {
  type AreaStats,
  type MarketAnalysis,
  classIndex,
  quantileBreaks,
} from './analysis';
import { DIVERGING_RAMP, SEQUENTIAL_RAMP } from './map-colors';

/** What the choropleth is coloured by. */
export const LAYER_KEYS = ['access', 'unserved', 'density'] as const;

export type LayerKey = (typeof LAYER_KEYS)[number];

export function isLayerKey(value: string): value is LayerKey {
  return (LAYER_KEYS as readonly string[]).includes(value);
}

/** A translation key in the `market` namespace, with its values. */
export interface ScaleLabel {
  key: string;
  values?: Record<string, string | number>;
}

export interface ChoroplethScale {
  title: ScaleLabel;
  /** One entry per class, lowest first. */
  classes: { color: string; label: ScaleLabel }[];
  /** Label for the areas this layer draws without a fill. */
  emptyLabel: ScaleLabel;
  /** Class index for an area, or null to draw it without a fill. */
  classOf: (stats: AreaStats) => number | null;
}

/** Upper bounds of the supply classes, as a share of the market average. */
const ACCESS_BREAKS = [0.5, 0.8, 1.25, 2];

const ACCESS_LABELS = [
  'market:legend.access.underHalf',
  'market:legend.access.below',
  'market:legend.access.average',
  'market:legend.access.above',
  'market:legend.access.overDouble',
];

const compact = new Intl.NumberFormat('en-CA', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

function rangeLabels(breaks: number[]): ScaleLabel[] {
  const first = breaks[0];
  const last = breaks[breaks.length - 1];

  if (first === undefined || last === undefined) {
    return [{ key: 'market:legend.range.all' }];
  }

  const fmt = (value: number) => compact.format(Math.round(value));

  return [
    { key: 'market:legend.range.under', values: { value: fmt(first) } },
    ...breaks.slice(1).map((upper, index) => ({
      key: 'market:legend.range.between',
      values: { from: fmt(breaks[index] ?? upper), to: fmt(upper) },
    })),
    { key: 'market:legend.range.over', values: { value: fmt(last) } },
  ];
}

function sequentialScale(
  title: ScaleLabel,
  emptyLabel: ScaleLabel,
  values: number[],
  valueOf: (stats: AreaStats) => number,
): ChoroplethScale {
  const breaks = quantileBreaks(values, SEQUENTIAL_RAMP.length);
  const labels = rangeLabels(breaks);
  // Fewer distinct values than classes: keep the darkest steps so the top
  // class always reads as "most".
  const colors = SEQUENTIAL_RAMP.slice(SEQUENTIAL_RAMP.length - labels.length);

  return {
    title,
    emptyLabel,
    classes: labels.map((label, index) => ({
      label,
      color: colors[index] ?? SEQUENTIAL_RAMP[4],
    })),
    classOf: (stats) => {
      const value = valueOf(stats);

      return value > 0 ? classIndex(value, breaks) : null;
    },
  };
}

export function buildScale(
  layer: LayerKey,
  analysis: MarketAnalysis,
): ChoroplethScale {
  switch (layer) {
    case 'access':
      return {
        title: { key: 'market:legend.access.title' },
        emptyLabel: { key: 'market:legend.noResidents' },
        classes: DIVERGING_RAMP.map((color, index) => ({
          color,
          label: {
            key: ACCESS_LABELS[index] ?? 'market:legend.access.average',
          },
        })),
        classOf: (stats) =>
          stats.ratio == null ? null : classIndex(stats.ratio, ACCESS_BREAKS),
      };

    case 'unserved':
      return sequentialScale(
        { key: 'market:legend.unserved.title' },
        { key: 'market:legend.unserved.empty' },
        analysis.areas.map((area) => area.unserved).filter((v) => v > 0),
        (stats) => stats.unserved,
      );

    case 'density':
      return sequentialScale(
        { key: 'market:legend.density.title' },
        { key: 'market:legend.noResidents' },
        analysis.areas.map((area) => area.density).filter((v) => v > 0),
        (stats) => stats.density,
      );
  }
}
