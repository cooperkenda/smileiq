'use client';

import { useMemo, useState } from 'react';

import { useRouter } from 'next/navigation';

import { ArrowDown01Icon } from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import { useQuery } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';

import { Button } from '@kit/ui/button';
import { Card, CardContent } from '@kit/ui/card';
import { Checkbox } from '@kit/ui/checkbox';
import { Label } from '@kit/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@kit/ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@kit/ui/tabs';
import { Trans } from '@kit/ui/trans';
import { cn } from '@kit/ui/utils';

import { Picker, type PickerOption } from '~/components/picker';
import { formatDate, formatNumber } from '~/lib/format';

import {
  SiteTable,
  SiteTableCell,
  SiteTableHead,
  SiteTableRow,
} from '../../_components/site-table';
import { ExternalLink } from '../../_components/text-link';
import {
  CATCHMENT_KEYS,
  CATCHMENT_PRESETS,
  type CatchmentKey,
  type ClinicStats,
  DEFAULT_CATCHMENT,
  LOW_ACCESS_RATIO,
  type MarketAnalysis,
  analyseMarket,
  isCatchmentKey,
} from '../_lib/analysis';
import { type MarketPlace, largestPlaces } from '../_lib/places';
import {
  LAYER_KEYS,
  type LayerKey,
  buildScale,
  isLayerKey,
} from '../_lib/scales';
import type {
  MarketAreaCollection,
  MarketClinic,
  MarketMeta,
  TrackedPractice,
} from '../_lib/types';
import { MarketLayout, MarketTitle } from './market-layout';
import { MarketLegend } from './market-legend';
import { MarketMap } from './market-map';
import type { MapFocus } from './market-map.lazy';
import { MarketPanelSkeleton } from './market-skeleton';

/** Municipalities offered in the zoom picker: all of them, in practice. */
const PLACE_LIMIT = 1000;

/** Rows in the low competition clinic ranking. */
const CLINIC_ROWS = 15;

/** The toolbar pill: `h-8`, fully rounded, filling its grid slot. */
const SELECT_TRIGGER_CLASS = 'h-8 w-full rounded-full';

const ROW_BUTTON_CLASS =
  'cursor-pointer text-left font-medium whitespace-normal underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-hidden';

interface MarketData {
  areas: MarketAreaCollection;
  clinics: MarketClinic[];
}

async function loadMarketData(slug: string): Promise<MarketData> {
  const base = `/market/${encodeURIComponent(slug)}`;
  const [areas, clinics] = await Promise.all([
    fetch(`${base}/areas.geojson`),
    fetch(`${base}/clinics.json`),
  ]);

  if (!areas.ok || !clinics.ok) {
    throw new Error(`Market data files are missing for "${slug}".`);
  }

  return { areas: await areas.json(), clinics: await clinics.json() };
}

/**
 * The market map page: controls, headline numbers and the two rankings in
 * the panel, the choropleth beside it. The census areas and clinics are
 * static files; every number is computed here, so changing the radius is
 * instant.
 */
export function MarketExplorer({
  markets,
  market,
  tracked,
}: {
  markets: { slug: string; name: string }[];
  market: MarketMeta;
  tracked: TrackedPractice[];
}) {
  const { t } = useTranslation('market');
  const router = useRouter();

  const [catchment, setCatchment] = useState<CatchmentKey>(DEFAULT_CATCHMENT);
  const [layer, setLayer] = useState<LayerKey>('access');
  const [showClinics, setShowClinics] = useState(true);
  const [showTracked, setShowTracked] = useState(true);
  const [showSites, setShowSites] = useState(true);
  const [focus, setFocus] = useState<MapFocus | null>(null);

  const { data, isError } = useQuery({
    queryKey: ['market-data', market.slug],
    queryFn: () => loadMarketData(market.slug),
    staleTime: Infinity,
  });

  const analysis = useMemo(
    () =>
      data
        ? analyseMarket(
            data.areas.features.map((feature) => feature.properties),
            data.clinics,
            CATCHMENT_PRESETS[catchment],
            tracked.map((practice) => ({
              lat: practice.latitude,
              lng: practice.longitude,
            })),
          )
        : null,
    [data, catchment, tracked],
  );

  const scale = useMemo(
    () => (analysis ? buildScale(layer, analysis) : null),
    [layer, analysis],
  );

  const places = useMemo(
    () =>
      data
        ? largestPlaces(
            data.areas.features.map((feature) => feature.properties),
            PLACE_LIMIT,
          )
        : [],
    [data],
  );

  const [placeName, setPlaceName] = useState<string | null>(null);

  const placeOptions = useMemo<PickerOption[]>(
    () =>
      places.map((place) => ({
        value: place.name,
        label: place.name,
        description: t('market:controls.placeResidents', {
          residents: formatNumber(place.pop),
        }),
      })),
    [places, t],
  );

  const flyTo = (lat: number, lng: number) =>
    setFocus((previous) => ({ lat, lng, seq: (previous?.seq ?? 0) + 1 }));

  const zoomToPlace = (place: MarketPlace) => {
    const [[south, west], [north, east]] = place.bounds;

    setFocus((previous) => ({
      lat: (south + north) / 2,
      lng: (west + east) / 2,
      bounds: place.bounds,
      seq: (previous?.seq ?? 0) + 1,
    }));
  };

  const controls = (
    <div className={'flex flex-col gap-4'}>
      <div className={'grid grid-cols-2 gap-2'}>
        <Control id={'market-select'} label={t('market:controls.market')}>
          <Select
            value={market.slug}
            onValueChange={(slug) => router.push(`/market?m=${slug}`)}
          >
            <SelectTrigger
              id={'market-select'}
              className={SELECT_TRIGGER_CLASS}
              data-test={'market-select'}
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {markets.map((entry) => (
                <SelectItem key={entry.slug} value={entry.slug}>
                  {entry.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Control>

        <Control id={'catchment-select'} label={t('market:controls.catchment')}>
          <Select
            value={catchment}
            onValueChange={(value) => {
              if (isCatchmentKey(value)) setCatchment(value);
            }}
          >
            <SelectTrigger
              id={'catchment-select'}
              className={SELECT_TRIGGER_CLASS}
              data-test={'catchment-select'}
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {CATCHMENT_KEYS.map((key) => (
                <SelectItem key={key} value={key}>
                  {t('market:controls.catchmentOption', {
                    urban: CATCHMENT_PRESETS[key].urbanKm,
                    rural: CATCHMENT_PRESETS[key].ruralKm,
                  })}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Control>

        <Control id={'layer-select'} label={t('market:controls.layer')}>
          <Select
            value={layer}
            onValueChange={(value) => {
              if (isLayerKey(value)) setLayer(value);
            }}
          >
            <SelectTrigger
              id={'layer-select'}
              className={SELECT_TRIGGER_CLASS}
              data-test={'layer-select'}
            >
              <SelectValue />
            </SelectTrigger>

            <SelectContent>
              {LAYER_KEYS.map((key) => (
                <SelectItem key={key} value={key}>
                  {t(`market:layers.${key}`)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Control>

        <Control id={'place-select'} label={t('market:controls.place')}>
          <Picker
            value={placeName}
            onChange={(name) => {
              const place = places.find((entry) => entry.name === name);

              setPlaceName(place ? place.name : null);

              if (place) zoomToPlace(place);
            }}
            options={placeOptions}
            searchPlaceholder={t('market:controls.placeSearch')}
            emptyMessage={t('market:controls.placeEmpty')}
            width={'w-72'}
            trigger={
              <Button
                id={'place-select'}
                variant={'outline'}
                disabled={places.length === 0}
                className={cn(
                  SELECT_TRIGGER_CLASS,
                  'cursor-pointer justify-between gap-2 font-normal',
                )}
                data-test={'place-select'}
              >
                <span
                  className={cn(
                    'truncate',
                    placeName ? undefined : 'text-muted-foreground',
                  )}
                >
                  {placeName ?? t('market:controls.placePlaceholder')}
                </span>

                <HugeiconsIcon
                  icon={ArrowDown01Icon}
                  size={14}
                  strokeWidth={2}
                  className={'text-muted-foreground shrink-0'}
                />
              </Button>
            }
          />
        </Control>
      </div>

      <div className={'flex flex-wrap items-center gap-x-4 gap-y-2'}>
        <Toggle
          id={'show-clinics'}
          label={t('market:controls.showClinics')}
          checked={showClinics}
          onChange={setShowClinics}
        />

        <Toggle
          id={'show-sites'}
          label={t('market:controls.showSites')}
          checked={showSites}
          onChange={setShowSites}
        />

        <Toggle
          id={'show-tracked'}
          label={t('market:controls.showTracked', {
            count: formatNumber(tracked.length),
          })}
          checked={showTracked}
          onChange={setShowTracked}
        />
      </div>
    </div>
  );

  const ready = data && analysis && scale;

  return (
    <MarketLayout
      panel={
        <>
          <MarketTitle />

          {controls}

          {isError ? (
            <p className={'text-muted-foreground text-sm'} role={'alert'}>
              <Trans i18nKey={'market:loadError'} />
            </p>
          ) : ready ? (
            <>
              <MarketLegend
                className={'sm:hidden'}
                scale={scale}
                showClinics={showClinics}
                showTracked={showTracked && tracked.length > 0}
                showSites={showSites}
              />

              <MarketStats analysis={analysis} />

              <MarketRankings
                analysis={analysis}
                clinics={data.clinics}
                tracked={tracked}
                onSelect={flyTo}
              />
            </>
          ) : (
            <MarketPanelSkeleton withControls={false} />
          )}

          <MarketSources market={market} />
        </>
      }
      map={
        ready ? (
          <MarketMap
            bbox={market.bbox}
            areas={data.areas}
            analysis={analysis}
            scale={scale}
            clinics={data.clinics}
            showClinics={showClinics}
            tracked={tracked}
            showTracked={showTracked}
            showSites={showSites}
            focus={focus}
          />
        ) : (
          <div className={'bg-muted h-full w-full'} />
        )
      }
    />
  );
}

function Control({
  id,
  label,
  className,
  children,
}: React.PropsWithChildren<{ id: string; label: string; className?: string }>) {
  return (
    <div className={className}>
      <Label
        htmlFor={id}
        className={'text-muted-foreground mb-1.5 block text-xs'}
      >
        {label}
      </Label>

      {children}
    </div>
  );
}

function Toggle({
  id,
  label,
  checked,
  onChange,
}: {
  id: string;
  label: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}) {
  return (
    <div className={'flex items-center gap-2'}>
      <Checkbox
        id={id}
        checked={checked}
        onCheckedChange={(value) => onChange(value === true)}
        data-test={id}
      />

      <Label htmlFor={id} className={'cursor-pointer text-sm font-normal'}>
        {label}
      </Label>
    </div>
  );
}

/** The market's four headline numbers, in one card. */
function MarketStats({ analysis }: { analysis: MarketAnalysis }) {
  const share = (part: number) =>
    Math.round((part / Math.max(1, analysis.population)) * 100);

  return (
    <Card>
      <CardContent className={'grid grid-cols-2 gap-x-6 gap-y-4 pt-6'}>
        <Stat
          label={<Trans i18nKey={'market:stats.residents'} />}
          value={formatNumber(analysis.population)}
        />

        <Stat
          label={<Trans i18nKey={'market:stats.clinics'} />}
          value={formatNumber(analysis.clinicCount)}
        />

        <Stat
          label={<Trans i18nKey={'market:stats.per10k'} />}
          value={(
            (analysis.clinicCount / Math.max(1, analysis.population)) *
            10_000
          ).toFixed(1)}
        />

        <Stat
          label={
            <Trans
              i18nKey={'market:stats.lowAccess'}
              values={{ percent: Math.round(LOW_ACCESS_RATIO * 100) }}
            />
          }
          value={formatNumber(analysis.lowAccessPop)}
          detail={
            <Trans
              i18nKey={'market:stats.lowAccessShare'}
              values={{ percent: share(analysis.lowAccessPop) }}
            />
          }
        />
      </CardContent>
    </Card>
  );
}

function Stat({
  label,
  value,
  detail,
}: {
  label: React.ReactNode;
  value: string;
  detail?: React.ReactNode;
}) {
  return (
    <div className={'flex flex-col gap-1'}>
      <p className={'text-muted-foreground text-sm'}>{label}</p>

      <p className={'text-2xl font-bold tracking-tight tabular-nums'}>
        {value}
      </p>

      {detail ? (
        <p className={'text-muted-foreground text-xs'}>{detail}</p>
      ) : null}
    </div>
  );
}

/** Highest score first; within a score, the bigger patient base. */
function byRating(a: { stats: ClinicStats }, b: { stats: ClinicStats }) {
  return (
    b.stats.score - a.stats.score || b.stats.patientBase - a.stats.patientBase
  );
}

/** Where to open, the clinics with the least competition, and our own. */
function MarketRankings({
  analysis,
  clinics,
  tracked,
  onSelect,
}: {
  analysis: MarketAnalysis;
  clinics: MarketClinic[];
  tracked: TrackedPractice[];
  onSelect: (lat: number, lng: number) => void;
}) {
  const { t } = useTranslation('market');
  const reach = {
    urban: analysis.catchment.urbanKm,
    rural: analysis.catchment.ruralKm,
  };

  const topClinics = clinics
    .flatMap((clinic, index) => {
      const stats = analysis.clinics[index];

      return stats && stats.popNear > 0 ? [{ clinic, stats }] : [];
    })
    .sort(byRating)
    .slice(0, CLINIC_ROWS);

  const ratedPractices = tracked
    .flatMap((practice, index) => {
      const stats = analysis.practices[index];

      return stats ? [{ practice, stats }] : [];
    })
    .sort(byRating);

  return (
    <Tabs defaultValue={'sites'} className={'min-w-0'}>
      {/* Scrolls sideways in its own box on a phone, like a wide table. */}
      <div className={'overflow-x-auto'}>
        <TabsList>
          <TabsTrigger value={'sites'} data-test={'market-tab-sites'}>
            <Trans i18nKey={'market:tabs.sites'} />
          </TabsTrigger>

          <TabsTrigger value={'clinics'} data-test={'market-tab-clinics'}>
            <Trans i18nKey={'market:tabs.clinics'} />
          </TabsTrigger>

          <TabsTrigger value={'tracked'} data-test={'market-tab-tracked'}>
            <Trans i18nKey={'market:tabs.tracked'} />
          </TabsTrigger>
        </TabsList>
      </div>

      <TabsContent value={'sites'} className={'flex flex-col gap-3'}>
        <p className={'text-muted-foreground text-sm'}>
          {t('market:sites.intro')}
        </p>

        <SiteTable
          head={
            <>
              <SiteTableHead>
                <Trans i18nKey={'market:sites.area'} />
              </SiteTableHead>
              <NumberHead i18nKey={'market:sites.residents'} />
              <NumberHead i18nKey={'market:sites.underServed'} />
              <NumberHead i18nKey={'market:sites.clinics'} />
              <NumberHead i18nKey={'market:sites.roomFor'} />
            </>
          }
        >
          {analysis.sites.map((site, index) => (
            <SiteTableRow key={site.areaIndex} data-test={'market-site-row'}>
              <SiteTableCell>
                <div className={'flex items-start gap-2'}>
                  <span
                    className={
                      'bg-foreground text-background mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full text-xs font-semibold tabular-nums'
                    }
                  >
                    {index + 1}
                  </span>

                  <div className={'flex flex-col'}>
                    <button
                      type={'button'}
                      className={ROW_BUTTON_CLASS}
                      onClick={() => onSelect(site.lat, site.lng)}
                    >
                      {site.csd}
                    </button>

                    <span className={'text-muted-foreground text-xs'}>
                      {t('market:sites.fromCentre', {
                        distance: Math.round(site.kmFromCentre),
                        bearing: site.bearing,
                      })}
                      {' · '}
                      {t(`market:setting.${site.setting}`, {
                        radius: site.reachKm,
                      })}
                    </span>
                  </div>
                </div>
              </SiteTableCell>

              <NumberCell>{formatNumber(site.popNear)}</NumberCell>
              <NumberCell>
                {formatNumber(Math.round(site.unservedNear))}
              </NumberCell>
              <NumberCell>{formatNumber(site.clinicsNear)}</NumberCell>
              <NumberCell>+{site.clinicGap.toFixed(1)}</NumberCell>
            </SiteTableRow>
          ))}
        </SiteTable>

        <p className={'text-muted-foreground text-xs'}>
          {t('market:sites.caption', reach)}
        </p>
      </TabsContent>

      <TabsContent value={'clinics'} className={'flex flex-col gap-3'}>
        <p className={'text-muted-foreground text-sm'}>
          {t('market:clinics.intro')}
        </p>

        <SiteTable
          head={
            <>
              <SiteTableHead>
                <Trans i18nKey={'market:clinics.clinic'} />
              </SiteTableHead>
              <NumberHead i18nKey={'market:clinics.residents'} />
              <NumberHead i18nKey={'market:clinics.clinics'} />
              <NumberHead i18nKey={'market:clinics.perClinic'} />
              <NumberHead i18nKey={'market:clinics.score'} />
            </>
          }
        >
          {topClinics.map(({ clinic, stats }) => (
            <SiteTableRow key={clinic.id} data-test={'market-clinic-row'}>
              <SiteTableCell>
                <div className={'flex flex-col'}>
                  <button
                    type={'button'}
                    className={ROW_BUTTON_CLASS}
                    onClick={() => onSelect(clinic.lat, clinic.lng)}
                  >
                    {clinic.name ?? t('market:clinics.unnamed')}
                  </button>

                  <span
                    className={
                      'text-muted-foreground text-xs whitespace-normal'
                    }
                  >
                    {[
                      clinic.addr,
                      t(`market:setting.${stats.setting}`, {
                        radius: stats.reachKm,
                      }),
                    ]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </div>
              </SiteTableCell>

              <NumberCell>{formatNumber(stats.popNear)}</NumberCell>
              <NumberCell>{formatNumber(stats.clinicsNear)}</NumberCell>
              <NumberCell>
                {formatNumber(Math.round(stats.patientBase))}
              </NumberCell>
              <NumberCell>{stats.score}</NumberCell>
            </SiteTableRow>
          ))}
        </SiteTable>

        <p className={'text-muted-foreground text-xs'}>
          {t('market:clinics.caption', reach)}
        </p>
      </TabsContent>

      <TabsContent value={'tracked'} className={'flex flex-col gap-3'}>
        <p className={'text-muted-foreground text-sm'}>
          {t('market:tracked.intro')}
        </p>

        {ratedPractices.length === 0 ? (
          <p className={'text-muted-foreground text-sm'}>
            {t('market:tracked.empty')}
          </p>
        ) : (
          <SiteTable
            head={
              <>
                <SiteTableHead>
                  <Trans i18nKey={'market:tracked.practice'} />
                </SiteTableHead>
                <SiteTableHead>
                  <Trans i18nKey={'market:tracked.competition'} />
                </SiteTableHead>
                <NumberHead i18nKey={'market:clinics.perClinic'} />
                <NumberHead i18nKey={'market:clinics.score'} />
              </>
            }
          >
            {ratedPractices.map(({ practice, stats }) => (
              <SiteTableRow key={practice.id} data-test={'market-tracked-row'}>
                <SiteTableCell>
                  <div className={'flex flex-col'}>
                    <button
                      type={'button'}
                      className={ROW_BUTTON_CLASS}
                      onClick={() =>
                        onSelect(practice.latitude, practice.longitude)
                      }
                    >
                      {practice.name}
                    </button>

                    <span
                      className={
                        'text-muted-foreground text-xs whitespace-normal'
                      }
                    >
                      {[
                        practice.city,
                        t(`market:setting.${stats.setting}`, {
                          radius: stats.reachKm,
                        }),
                        stats.matched ? null : t('market:tracked.unmatched'),
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </span>
                  </div>
                </SiteTableCell>

                <SiteTableCell>
                  {t(`market:competition.levels.${stats.level}`)}
                </SiteTableCell>
                <NumberCell>
                  {formatNumber(Math.round(stats.patientBase))}
                </NumberCell>
                <NumberCell>{stats.score}</NumberCell>
              </SiteTableRow>
            ))}
          </SiteTable>
        )}

        <p className={'text-muted-foreground text-xs'}>
          {t('market:tracked.caption')}
        </p>
      </TabsContent>
    </Tabs>
  );
}

function NumberHead({ i18nKey }: { i18nKey: string }) {
  return (
    <SiteTableHead className={'text-right'}>
      <Trans i18nKey={i18nKey} />
    </SiteTableHead>
  );
}

function NumberCell({ children }: React.PropsWithChildren) {
  return (
    <SiteTableCell className={'text-right tabular-nums'}>
      {children}
    </SiteTableCell>
  );
}

/** How the numbers are made, and where the data comes from. */
function MarketSources({ market }: { market: MarketMeta }) {
  return (
    <div
      className={
        'text-muted-foreground flex flex-col gap-2 border-t pt-4 text-xs'
      }
    >
      <p>
        <Trans i18nKey={'market:method'} />
      </p>

      <p className={'text-foreground font-semibold'}>
        <Trans i18nKey={'market:sourcesTitle'} />
      </p>

      <ul className={'flex flex-col gap-2'}>
        {market.sources.map((source) => (
          <li key={source.url}>
            <ExternalLink href={source.url} className={'inline text-xs'}>
              {source.name}
            </ExternalLink>
            {'. '}
            <Trans
              i18nKey={'market:source'}
              values={{
                vintage: source.vintage,
                date: formatDate(source.retrieved),
                licence: source.licence,
              }}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}
