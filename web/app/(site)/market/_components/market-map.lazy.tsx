'use client';

import { useEffect, useRef } from 'react';

import type { TFunction } from 'i18next';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useTranslation } from 'react-i18next';

import { formatNumber } from '~/lib/format';
import { MAP_TILES } from '~/lib/map-tiles';

import type { ClinicStats, MarketAnalysis } from '../_lib/analysis';
import { AREA_OUTLINE, MARK_INK, MARK_SURFACE } from '../_lib/map-colors';
import type { ChoroplethScale } from '../_lib/scales';
import type {
  MarketAreaCollection,
  MarketClinic,
  MarketMeta,
  TrackedPractice,
} from '../_lib/types';
import { MarketLegend } from './market-legend';
import './market-map.css';

/** Zoom used when a list row asks the map to show one place. */
const FOCUS_ZOOM = 13;

/** Edge of a candidate site pin, in px. */
const SITE_PIN_SIZE = 24;

export interface MapFocus {
  lat: number;
  lng: number;
  /** When set, fit this box instead of zooming to the point. */
  bounds?: [[number, number], [number, number]];
  /** Bumped on every request so selecting the same row again flies again. */
  seq: number;
}

export interface MarketMapProps {
  bbox: MarketMeta['bbox'];
  areas: MarketAreaCollection;
  analysis: MarketAnalysis;
  scale: ChoroplethScale;
  clinics: MarketClinic[];
  showClinics: boolean;
  tracked: TrackedPractice[];
  showTracked: boolean;
  showSites: boolean;
  focus: MapFocus | null;
}

/**
 * Fill strength by population density (residents per km²). A choropleth gives
 * the most ink to the largest areas, which are the thinly settled rural ones,
 * so fill is lighter where few people live and the colour that stands out is
 * the colour that describes the most residents. Rural areas stay clearly
 * coloured: they have residents, just spread out.
 */
function fillOpacityFor(density: number): number {
  if (density < 50) return 0.34;
  if (density < 400) return 0.5;

  return 0.74;
}

/** "Competition: Low. More residents per clinic than 72% of rural clinics…" */
function competitionLine(stats: ClinicStats, t: TFunction<'market'>): string {
  return t('market:competition.line', {
    level: t(`market:competition.levels.${stats.level}`),
    score: stats.score,
    peers: t(`market:competition.peers.${stats.peers}`),
  });
}

/**
 * Leaflet's canvas renderer can run a repaint it queued after its canvas was
 * destroyed (React mounting the map twice in development is one way), and
 * then throws on the missing context. This one skips such a repaint and
 * forgets the cancelled request, so a later repaint can still be queued.
 */
const SafeCanvas = L.Canvas.extend({
  _redraw(this: { _ctx?: CanvasRenderingContext2D; _redrawRequest: number | null }) {
    if (!this._ctx) {
      this._redrawRequest = null;

      return;
    }

    (L.Canvas.prototype as unknown as { _redraw: () => void })._redraw.call(
      this,
    );
  },
  _destroyContainer(this: { _redrawRequest: number | null }) {
    (
      L.Canvas.prototype as unknown as { _destroyContainer: () => void }
    )._destroyContainer.call(this);
    this._redrawRequest = null;
  },
});

/** Clinic names, addresses and URLs come from open data: never trust them. */
function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function safeHttpUrl(raw: string | null): string | null {
  if (!raw) return null;

  try {
    const url = new URL(raw);

    return url.protocol === 'http:' || url.protocol === 'https:'
      ? url.href
      : null;
  } catch {
    return null;
  }
}

/**
 * Bounds of where people live: the middle 94% of residents on each axis. A
 * metro's census boundary takes in a wide rural fringe whose few, huge areas
 * would otherwise dominate the opening view.
 */
function populatedBounds(
  areas: MarketAreaCollection,
): L.LatLngBoundsLiteral | null {
  const points = areas.features
    .map((feature) => feature.properties)
    .filter((area) => area.pop > 0);
  const total = points.reduce((sum, area) => sum + area.pop, 0);

  if (total === 0) return null;

  const quantile = (axis: 0 | 1, q: number): number => {
    const sorted = [...points].sort((a, b) => a.c[axis] - b.c[axis]);
    let seen = 0;

    for (const area of sorted) {
      seen += area.pop;

      if (seen >= q * total) return area.c[axis];
    }

    return sorted[sorted.length - 1]?.c[axis] ?? 0;
  };

  return [
    [quantile(1, 0.03), quantile(0, 0.03)],
    [quantile(1, 0.97), quantile(0, 0.97)],
  ];
}

function siteIcon(rank: number): L.DivIcon {
  return L.divIcon({
    className: 'market-site-pin',
    html: `<span class="market-site-pin__disc">${rank}</span>`,
    iconSize: [SITE_PIN_SIZE, SITE_PIN_SIZE],
    iconAnchor: [SITE_PIN_SIZE / 2, SITE_PIN_SIZE / 2],
    popupAnchor: [0, -SITE_PIN_SIZE / 2 - 2],
  });
}

/**
 * The Leaflet map itself: census areas as a choropleth on one canvas, every
 * known clinic as a dot, our own practices as rings and the ranked candidate
 * sites as numbered pins.
 */
export function MarketMapCanvas({
  bbox,
  areas,
  analysis,
  scale,
  clinics,
  showClinics,
  tracked,
  showTracked,
  showSites,
  focus,
}: MarketMapProps) {
  const { t } = useTranslation('market');

  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<L.Map | null>(null);
  const areaLayerRef = useRef<L.GeoJSON | null>(null);
  const clinicLayerRef = useRef<L.LayerGroup | null>(null);
  const trackedLayerRef = useRef<L.LayerGroup | null>(null);
  const siteLayerRef = useRef<L.LayerGroup | null>(null);

  // Leaflet callbacks outlive renders; they read the latest values from here.
  const live = useRef({ analysis, scale, t });
  const initialBbox = useRef(bbox);

  // Map shell. preferCanvas: a metro is thousands of polygons, far past what
  // SVG paths handle smoothly.
  useEffect(() => {
    const container = containerRef.current;

    if (!container || mapRef.current) return;

    const [minLng, minLat, maxLng, maxLat] = initialBbox.current;
    const map = L.map(container, {
      preferCanvas: true,
      renderer: new SafeCanvas() as L.Canvas,
    });

    map.fitBounds([
      [minLat, minLng],
      [maxLat, maxLng],
    ]);

    L.tileLayer(MAP_TILES.url, {
      attribution: MAP_TILES.attribution,
      maxZoom: MAP_TILES.maxZoom,
    }).addTo(map);

    mapRef.current = map;

    // Leaflet only re-measures on window resize; the pane also changes size
    // when the page layout settles.
    const resize = new ResizeObserver(() => map.invalidateSize());

    resize.observe(container);

    // Canvas paths paint in the order they were added: areas, then clinics,
    // then our practices. Site pins are DOM markers and sit above all of it.
    clinicLayerRef.current = L.layerGroup();
    trackedLayerRef.current = L.layerGroup();
    siteLayerRef.current = L.layerGroup();

    return () => {
      resize.disconnect();
      map.remove();
      mapRef.current = null;
      areaLayerRef.current = null;
      clinicLayerRef.current = null;
      trackedLayerRef.current = null;
      siteLayerRef.current = null;
    };
  }, []);

  // Census areas. Built once; recoloured in place when the scale changes.
  useEffect(() => {
    const map = mapRef.current;

    if (!map) return;

    const indexOf = new Map<unknown, number>(
      areas.features.map((feature, index) => [feature, index]),
    );

    const styleOf = (feature?: unknown): L.PathOptions => {
      const index = feature ? indexOf.get(feature) : undefined;
      const stats =
        index === undefined ? undefined : live.current.analysis.areas[index];
      const cls = stats ? live.current.scale.classOf(stats) : null;
      const color =
        cls == null ? undefined : live.current.scale.classes[cls]?.color;

      if (!stats || !color) {
        return {
          color: AREA_OUTLINE,
          weight: 0.4,
          opacity: 0.8,
          fillOpacity: 0,
        };
      }

      return {
        color: MARK_SURFACE,
        weight: 0.6,
        opacity: 0.9,
        fillColor: color,
        fillOpacity: fillOpacityFor(stats.density),
      };
    };

    const tooltipOf = (index: number): string => {
      const area = areas.features[index]?.properties;
      const stats = live.current.analysis.areas[index];

      if (!area || !stats) return '';

      const { marketPer10k } = live.current.analysis;
      const translate = live.current.t;
      const rows: [string, string][] = [
        [translate('market:map.residents'), formatNumber(area.pop)],
        [
          translate('market:map.setting'),
          translate(`market:setting.${stats.setting}`, {
            radius: stats.reachKm,
          }),
        ],
      ];

      if (stats.ratio != null) {
        rows.push(
          [
            translate('market:map.density'),
            formatNumber(Math.round(stats.density)),
          ],
          [
            translate('market:map.clinicsNear', { radius: stats.reachKm }),
            formatNumber(stats.clinicsNear),
          ],
          [
            translate('market:map.per10k'),
            translate('market:map.per10kValue', {
              value: stats.access.toFixed(1),
              market: marketPer10k.toFixed(1),
            }),
          ],
          [
            translate('market:map.shareOfAverage'),
            `${Math.round(stats.ratio * 100)}%`,
          ],
        );
      }

      return (
        `<div class="market-tip">` +
        `<div class="market-tip__title">${escapeHtml(area.csd)}</div>` +
        `<div class="market-tip__meta">${escapeHtml(translate('market:map.area', { id: area.id }))}</div>` +
        rows
          .map(
            ([label, value]) =>
              `<div class="market-tip__row"><span>${escapeHtml(label)}</span><span>${escapeHtml(value)}</span></div>`,
          )
          .join('') +
        `</div>`
      );
    };

    const layer = L.geoJSON(areas as never, {
      style: styleOf,
      onEachFeature: (feature, path) => {
        const index = indexOf.get(feature);

        if (index === undefined) return;

        path.bindTooltip(() => tooltipOf(index), { sticky: true, opacity: 1 });
        path.on('mouseover', () => {
          (path as L.Path).setStyle({ color: MARK_INK, weight: 2, opacity: 1 });
        });
        path.on('mouseout', () => layer.resetStyle(path as L.Path));
      },
    }).addTo(map);

    layer.bringToBack();
    areaLayerRef.current = layer;

    const core = populatedBounds(areas);

    if (core) {
      map.invalidateSize();
      map.fitBounds(core, { padding: [16, 16] });
    }

    return () => {
      // On unmount the map shell's cleanup has already removed the map and
      // its canvas; removing the layer then would ask the gone canvas to
      // repaint. Only detach it from a map that is still live.
      if (mapRef.current === map) layer.remove();

      areaLayerRef.current = null;
    };
  }, [areas]);

  useEffect(() => {
    live.current = { analysis, scale, t };

    const layer = areaLayerRef.current;

    // Run the layer's own style function again, against the new scale.
    layer?.eachLayer((path) => layer.resetStyle(path as L.Path));
  }, [analysis, scale, t]);

  // Every known clinic in the market.
  useEffect(() => {
    const map = mapRef.current;
    const group = clinicLayerRef.current;

    if (!map || !group) return;

    group.clearLayers();

    if (!showClinics) {
      group.remove();

      return;
    }

    clinics.forEach((clinic, index) => {
      const stats = analysis.clinics[index];
      const website = safeHttpUrl(clinic.website);
      const lines = [
        `<div class="market-tip__title">${escapeHtml(clinic.name ?? t('market:clinics.unnamed'))}</div>`,
        clinic.addr ? `<div>${escapeHtml(clinic.addr)}</div>` : '',
        website
          ? `<div><a href="${escapeHtml(website)}" target="_blank" rel="noopener noreferrer">${escapeHtml(t('market:map.website'))}</a></div>`
          : '',
        stats
          ? `<div class="market-tip__meta">${escapeHtml(
              t('market:map.clinicSummary', {
                count: stats.clinicsNear,
                formatted: formatNumber(stats.clinicsNear),
                residents: formatNumber(stats.popNear),
                radius: stats.reachKm,
                perClinic: formatNumber(Math.round(stats.patientBase)),
              }),
            )}</div>` +
            `<div class="market-tip__meta">${escapeHtml(competitionLine(stats, t))}</div>`
          : '',
      ];

      L.circleMarker([clinic.lat, clinic.lng], {
        radius: 4,
        color: MARK_SURFACE,
        weight: 1.5,
        fillColor: MARK_INK,
        fillOpacity: 1,
      })
        .bindPopup(lines.join(''))
        .addTo(group);
    });

    group.addTo(map);
  }, [clinics, analysis, showClinics, t]);

  // Practices from our own database: hollow rings, so they read as a
  // different kind of mark from the clinic dots without relying on colour.
  // Depends on the clinic layer's inputs too, so the rings are re-added
  // after the dots and stay on top of them.
  useEffect(() => {
    const map = mapRef.current;
    const group = trackedLayerRef.current;

    if (!map || !group) return;

    group.clearLayers();

    if (!showTracked) {
      group.remove();

      return;
    }

    tracked.forEach((practice, index) => {
      const rating = analysis.practices[index];
      const name = escapeHtml(practice.name);
      const title = practice.slug
        ? `<a href="/practices/${encodeURIComponent(practice.slug)}">${name}</a>`
        : `<span class="market-tip__title">${name}</span>`;

      L.circleMarker([practice.latitude, practice.longitude], {
        radius: 7,
        color: MARK_INK,
        weight: 2.5,
        fillColor: MARK_SURFACE,
        fillOpacity: 0.9,
      })
        .bindPopup(
          `<div>${title}</div>` +
            (practice.city ? `<div>${escapeHtml(practice.city)}</div>` : '') +
            `<div class="market-tip__meta">${escapeHtml(t('market:map.inSmileiq'))}</div>` +
            (rating
              ? `<div class="market-tip__meta">${escapeHtml(competitionLine(rating, t))}</div>`
              : ''),
        )
        .addTo(group);
    });

    group.addTo(map);
  }, [tracked, showTracked, clinics, analysis, showClinics, t]);

  // Ranked candidate sites.
  useEffect(() => {
    const map = mapRef.current;
    const group = siteLayerRef.current;

    if (!map || !group) return;

    group.clearLayers();

    if (!showSites) {
      group.remove();

      return;
    }

    analysis.sites.forEach((site, index) => {
      const title = t('market:map.siteTitle', { rank: index + 1 });

      L.marker([site.lat, site.lng], {
        icon: siteIcon(index + 1),
        title,
        zIndexOffset: 500,
      })
        .bindPopup(
          `<div class="market-tip__title">${escapeHtml(`${title} · ${site.csd}`)}</div>` +
            `<div class="market-tip__meta">${escapeHtml(
              t('market:map.siteSummary', {
                count: site.clinicsNear,
                formatted: formatNumber(site.clinicsNear),
                unserved: formatNumber(Math.round(site.unservedNear)),
                residents: formatNumber(site.popNear),
                radius: site.reachKm,
                gap: site.clinicGap.toFixed(1),
              }),
            )}</div>`,
        )
        .addTo(group);
    });

    group.addTo(map);
  }, [analysis, showSites, t]);

  useEffect(() => {
    if (!focus) return;

    if (focus.bounds) {
      mapRef.current?.flyToBounds(focus.bounds, {
        padding: [24, 24],
        maxZoom: FOCUS_ZOOM,
        duration: 0.6,
      });

      return;
    }

    mapRef.current?.flyTo([focus.lat, focus.lng], FOCUS_ZOOM, {
      duration: 0.6,
    });
  }, [focus]);

  return (
    <>
      <div ref={containerRef} className={'z-0 h-full w-full'} />

      {/* From `sm` the legend floats over the map; on a phone it would cover
          it, so the panel shows it instead (`MarketExplorer`). */}
      <MarketLegend
        className={'absolute bottom-6 left-3 z-10 hidden max-w-60 sm:flex'}
        scale={scale}
        showClinics={showClinics}
        showTracked={showTracked && tracked.length > 0}
        showSites={showSites}
      />
    </>
  );
}
