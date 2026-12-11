'use client';

import { useTranslation } from 'react-i18next';

import { cn } from '@kit/ui/utils';

import { MARK_INK, MARK_SURFACE } from '../_lib/map-colors';
import type { ChoroplethScale, ScaleLabel } from '../_lib/scales';

/**
 * The map's key: the choropleth classes, then the marks drawn over them.
 * A card; the host places it (floating over the map, or in the panel on a
 * phone).
 */
export function MarketLegend({
  scale,
  showClinics,
  showTracked,
  showSites,
  className,
}: {
  scale: ChoroplethScale;
  showClinics: boolean;
  showTracked: boolean;
  showSites: boolean;
  className?: string;
}) {
  const { t } = useTranslation('market');
  const text = (label: ScaleLabel) => t(label.key, label.values ?? {});

  return (
    <div
      className={cn(
        'bg-card shadow-card flex flex-col gap-2 rounded-lg border p-3 text-xs',
        className,
      )}
    >
      <p className={'leading-snug font-semibold'}>{text(scale.title)}</p>

      <ul className={'flex flex-col gap-1'}>
        {scale.classes.map((entry) => (
          <LegendRow
            key={entry.color}
            label={text(entry.label)}
            mark={
              <span
                className={'border-foreground/10 h-3 w-5 rounded-xs border'}
                style={{ background: entry.color }}
              />
            }
          />
        ))}

        <LegendRow
          label={text(scale.emptyLabel)}
          mark={
            <span
              className={'border-foreground/30 h-3 w-5 rounded-xs border'}
            />
          }
        />
      </ul>

      <p className={'text-muted-foreground leading-snug'}>
        {t('market:legend.fainter')}
      </p>

      {showClinics || showTracked || showSites ? (
        <ul className={'flex flex-col gap-1 border-t pt-2'}>
          {showClinics ? (
            <LegendRow
              label={t('market:legend.clinic')}
              mark={
                <span
                  className={'ring-background size-2.5 rounded-full ring-2'}
                  style={{ background: MARK_INK }}
                />
              }
            />
          ) : null}

          {showTracked ? (
            <LegendRow
              label={t('market:legend.tracked')}
              mark={
                <span
                  className={'size-3.5 rounded-full border-[2.5px]'}
                  style={{ background: MARK_SURFACE, borderColor: MARK_INK }}
                />
              }
            />
          ) : null}

          {showSites ? (
            <LegendRow
              label={t('market:legend.candidateSite')}
              mark={
                <span
                  className={
                    'bg-foreground text-background flex size-4 items-center justify-center rounded-full text-[9px] font-semibold'
                  }
                >
                  1
                </span>
              }
            />
          ) : null}
        </ul>
      ) : null}
    </div>
  );
}

/** One legend line: a mark in a fixed-width slot, then its label. */
function LegendRow({
  mark,
  label,
}: {
  mark: React.ReactNode;
  label: React.ReactNode;
}) {
  return (
    <li className={'flex items-center gap-2'}>
      <span className={'flex w-5 shrink-0 justify-center'} aria-hidden>
        {mark}
      </span>

      <span className={'text-muted-foreground'}>{label}</span>
    </li>
  );
}
