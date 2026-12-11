'use client';

import { useEffect, useEffectEvent, useRef, useState } from 'react';

import {
  Add01Icon,
  Gps01Icon,
  Loading03Icon,
  MinusSignIcon,
  Satellite01Icon,
} from '@hugeicons-pro/core-stroke-standard';
import { HugeiconsIcon } from '@hugeicons/react';
import type { IconSvgElement } from '@hugeicons/react';
import * as L from 'leaflet';
import { MarkerClusterGroup } from 'leaflet.markercluster';
import 'leaflet/dist/leaflet.css';

import { Button } from '@kit/ui/button';
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from '@kit/ui/tooltip';
import { cn } from '@kit/ui/utils';

import { faviconUrl } from '~/lib/favicon';
import { MAP_TILES, SATELLITE_TILES } from '~/lib/map-tiles';

import { OWNERSHIP_COLOR_VAR } from '../_lib/practice-point';
import type {
  MappedPracticePoint,
  OwnershipType,
  PracticesMapLabels,
  PracticesMapProps,
} from '../_lib/practice-point';
import './practices-map.css';

type Inset = NonNullable<PracticesMapProps['inset']>;

/**
 * The cluster layer. The plugin's own types target Leaflet 2, so against the
 * Leaflet 1.9 types it does not read as a layer; `createClusterGroup` proves
 * it is one at runtime and this is the type that proof yields.
 */
type ClusterGroup = MarkerClusterGroup<L.Marker> & L.FeatureGroup;

interface Pin {
  point: MappedPracticePoint;
  marker: L.Marker;
}

/** Everything Leaflet owns, kept out of React state. */
interface MapState {
  map: L.Map;
  cluster: ClusterGroup;
  userLayer: L.LayerGroup;
  pins: Map<string, Pin>;
  /** Pin icons by domain, ownership, selected and save state. */
  icons: Map<string, L.DivIcon>;
  /** Quick save, as last passed in by the parent. */
  save: SaveState;
  /** The `points` array the pins were last built from. */
  points: MappedPracticePoint[] | null;
  /** The set of point ids the view was last fitted to. */
  idsKey: string | null;
  selected: Pin | null;
}

interface SaveState {
  enabled: boolean;
  saved: ReadonlySet<string>;
  saving: ReadonlySet<string>;
}

/** What a pin's quick save badge shows. */
type SaveBadge = 'none' | 'add' | 'saving' | 'saved';

const NO_IDS: ReadonlySet<string> = new Set();

type LocateStatus =
  'idle' | 'locating' | 'blocked' | 'timeout' | 'unavailable' | 'unsupported';

const NO_INSET: Inset = { top: 0, right: 0, bottom: 0, left: 0 };

/** Canada, shown until there are points to fit. */
const DEFAULT_CENTER: L.LatLngTuple = [56, -96];
const DEFAULT_ZOOM = 4;
const MIN_ZOOM = 2;
/** One ceiling for the map; a source that stops sooner is scaled up. */
const MAX_ZOOM = Math.max(MAP_TILES.maxZoom, SATELLITE_TILES.maxZoom);
/** Fitting a handful of neighbours never zooms in past street level. */
const MAX_FIT_ZOOM = 14;
/** Closest zoom the map jumps to when centring on the viewer. */
const LOCATE_ZOOM = 12;

/** From this zoom up only pins that sit on top of each other stay grouped. */
const UNCLUSTER_ZOOM = 15;
const CLUSTER_RADIUS = 56;
const OVERLAP_RADIUS = 12;

const PIN_SIZE = 28;
const SELECTED_PIN_SIZE = 38;
const SELECTED_Z_OFFSET = 10_000;
const USER_Z_OFFSET = 20_000;

/** Keeps a whole pin, not only its centre, inside the visible area. */
const EDGE_MARGIN = 32;
/** Width the control stack takes on the right edge. */
const CONTROLS_GUTTER = 48;
/** Gap between the control stack and the map's right edge. */
const CONTROLS_MARGIN = 12;
/** Gap under the control stack, leaving the tile credits a line of their own. */
const CONTROLS_BOTTOM = 28;

// divIcon instead of the stock marker: Leaflet's default icon images 404 under
// bundlers, and these match the product look anyway.
const USER_ICON = L.divIcon({
  className: 'practice-user-dot',
  html: '<span class="practice-user-dot__core"></span>',
  iconSize: [18, 18],
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

/**
 * A practice pin: the domain's favicon in a tile ringed in the ownership
 * colour, over a dot in the same colour that shows when there is no favicon.
 * The practice name is not part of the icon (it goes on the marker), so one
 * icon serves every practice with the same domain and ownership.
 */
function buildPinIcon(
  domain: string | null,
  ownership: OwnershipType,
  selected: boolean,
  badge: SaveBadge,
): L.DivIcon {
  const url = faviconUrl(domain, 64);
  const size = selected ? SELECTED_PIN_SIZE : PIN_SIZE;

  const logo = url
    ? `<img class="practice-pin__logo" src="${escapeHtml(url)}" alt="" draggable="false" referrerpolicy="no-referrer" />`
    : '';

  return L.divIcon({
    className: selected
      ? 'practice-pin practice-pin--selected'
      : 'practice-pin',
    html: `<span class="practice-pin__tile" style="--pin-color:var(${OWNERSHIP_COLOR_VAR[ownership]})"><span class="practice-pin__dot"></span>${logo}</span>${saveBadgeHtml(badge)}`,
    iconSize: [size, size],
  });
}

/**
 * The quick save corner badge. Hidden from assistive tech and out of the tab
 * order on purpose: a control inside the marker (itself a button) would be a
 * nested interactive element, and the same save is reachable by keyboard
 * from the preview card. Clicks reach it through the map's delegated
 * listener, which finds the practice from the marker's `data-practice-id`.
 */
function saveBadgeHtml(badge: SaveBadge): string {
  if (badge === 'none') return '';

  return `<span class="practice-pin__save practice-pin__save--${badge}" aria-hidden="true"></span>`;
}

function saveBadge(save: SaveState, id: string): SaveBadge {
  if (save.saved.has(id)) return 'saved';
  if (!save.enabled) return 'none';
  if (save.saving.has(id)) return 'saving';

  return 'add';
}

function pinIcon(
  state: MapState,
  point: MappedPracticePoint,
  selected: boolean,
): L.DivIcon {
  const badge = saveBadge(state.save, point.id);
  const key = `${point.domain ?? ''}|${point.ownershipType}|${selected ? 1 : 0}|${badge}`;
  const cached = state.icons.get(key);

  if (cached) return cached;

  const icon = buildPinIcon(point.domain, point.ownershipType, selected, badge);
  state.icons.set(key, icon);

  return icon;
}

/** The count bubble, a step larger for each order of magnitude. */
function clusterIcon(count: number): L.DivIcon {
  const size = count < 10 ? 32 : count < 100 ? 38 : count < 1000 ? 44 : 52;

  return L.divIcon({
    className: 'practice-cluster',
    html: `<span class="practice-cluster__bubble">${count.toLocaleString()}</span>`,
    iconSize: [size, size],
  });
}

function createClusterGroup(labelFor: (count: number) => string): ClusterGroup {
  const group = new MarkerClusterGroup<L.Marker>({
    // No `disableClusteringAtZoom`: that would leave practices sharing an
    // address stacked with no way to reach the ones underneath. A tiny
    // radius at high zoom ungroups everything else and keeps true overlaps
    // as a cluster that spreads apart on click.
    maxClusterRadius: (zoom) =>
      zoom >= UNCLUSTER_ZOOM ? OVERLAP_RADIUS : CLUSTER_RADIUS,
    zoomToBoundsOnClick: true,
    spiderfyOnMaxZoom: true,
    showCoverageOnHover: false,
    spiderLegPolylineOptions: {
      weight: 1.5,
      opacity: 0.6,
      className: 'practice-spider-leg',
    },
    iconCreateFunction: (cluster) => clusterIcon(cluster.getChildCount()),
    clusterLabel: (cluster) => labelFor(cluster.getChildCount()),
  });

  if (!(group instanceof L.FeatureGroup)) {
    // Two copies of Leaflet in the bundle: the plugin extended the other one.
    throw new Error('leaflet.markercluster is not built on the loaded Leaflet');
  }

  return group;
}

function samePin(a: MappedPracticePoint, b: MappedPracticePoint): boolean {
  return (
    a.latitude === b.latitude &&
    a.longitude === b.longitude &&
    a.name === b.name &&
    a.domain === b.domain &&
    a.ownershipType === b.ownershipType
  );
}

function createMarker(
  state: MapState,
  point: MappedPracticePoint,
  onActivate: (id: string) => void,
): L.Marker {
  const marker = L.marker([point.latitude, point.longitude], {
    icon: pinIcon(state, point, false),
    title: point.name,
    keyboard: true,
    riseOnHover: true,
  });

  marker.on('click', () => onActivate(point.id));

  // Leaflet 1.9 makes a marker a focusable button but leaves its keys to us.
  marker.on('keypress', (event) => {
    const key = event.originalEvent.key;

    if (key === 'Enter' || key === ' ') {
      event.originalEvent.preventDefault();
      onActivate(point.id);
    }
  });

  // The element is made anew each time the cluster layer shows the marker.
  marker.on('add', () => {
    const element = marker.getElement();

    element?.setAttribute('aria-label', point.name);
    element?.setAttribute('data-practice-id', point.id);
  });

  return marker;
}

/**
 * Brings the pins in line with `points`, touching only the ones that were
 * added, removed or changed. Returns whether the SET of ids changed.
 */
function syncPins(
  state: MapState,
  points: MappedPracticePoint[],
  onActivate: (id: string) => void,
): boolean {
  const next = new Map<string, MappedPracticePoint>();

  for (const point of points) {
    next.set(point.id, point);
  }

  const removed: L.Marker[] = [];

  for (const [id, pin] of state.pins) {
    const point = next.get(id);

    if (!point || !samePin(pin.point, point)) {
      removed.push(pin.marker);
      state.pins.delete(id);
    }
  }

  const added: L.Marker[] = [];

  for (const point of next.values()) {
    if (state.pins.has(point.id)) continue;

    const marker = createMarker(state, point, onActivate);

    state.pins.set(point.id, { point, marker });
    added.push(marker);
  }

  if (removed.length > 0) state.cluster.removeLayers(removed);
  if (added.length > 0) state.cluster.addLayers(added);

  const idsKey = [...next.keys()].sort().join('\n');
  const changed = idsKey !== state.idsKey;

  state.points = points;
  state.idsKey = idsKey;

  return changed;
}

/**
 * Redraws the pins whose save badge changed. Leaflet's div icon reuses the
 * marker element, so the attributes set on `add` survive.
 */
function refreshSaveBadges(state: MapState) {
  for (const pin of state.pins.values()) {
    const icon = pinIcon(state, pin.point, state.selected === pin);

    if (pin.marker.options.icon !== icon) pin.marker.setIcon(icon);
  }
}

function setPinSelected(state: MapState, pin: Pin, selected: boolean) {
  pin.marker.setIcon(pinIcon(state, pin.point, selected));
  pin.marker.setZIndexOffset(selected ? SELECTED_Z_OFFSET : 0);
}

/**
 * Moves the highlight to the pin of `selectedId`, redrawing at most the two
 * pins involved. Returns the pin to bring into view, if the selection moved
 * to a different practice.
 */
function applySelection(
  state: MapState,
  selectedId: string | null,
): Pin | null {
  const previous = state.selected;
  const next = selectedId ? (state.pins.get(selectedId) ?? null) : null;

  if (previous?.marker === next?.marker) return null;

  // Skip a previous pin that `syncPins` has already thrown away.
  if (previous && state.pins.get(previous.point.id) === previous) {
    setPinSelected(state, previous, false);
  }

  if (next) setPinSelected(state, next, true);

  state.selected = next;

  return next && next.point.id !== previous?.point.id ? next : null;
}

/** Leaflet padding that keeps content clear of the panels and the controls. */
function viewPadding(inset: Inset): {
  paddingTopLeft: L.PointTuple;
  paddingBottomRight: L.PointTuple;
} {
  return {
    paddingTopLeft: [inset.left + EDGE_MARGIN, inset.top + EDGE_MARGIN],
    paddingBottomRight: [
      inset.right + EDGE_MARGIN + CONTROLS_GUTTER,
      inset.bottom + EDGE_MARGIN,
    ],
  };
}

function showUserLocation(
  state: MapState,
  position: GeolocationPosition,
  title: string,
  inset: Inset,
) {
  const { map, userLayer } = state;
  const here = L.latLng(position.coords.latitude, position.coords.longitude);

  userLayer.clearLayers();

  L.circle(here, {
    radius: position.coords.accuracy,
    weight: 1,
    interactive: false,
    className: 'practice-user-accuracy',
  }).addTo(userLayer);

  L.marker(here, {
    icon: USER_ICON,
    title,
    keyboard: false,
    zIndexOffset: USER_Z_OFFSET,
  }).addTo(userLayer);

  // Centre on the part of the map the panels leave uncovered.
  const zoom = Math.max(map.getZoom(), LOCATE_ZOOM);
  const offset = L.point(
    (inset.right + CONTROLS_GUTTER - inset.left) / 2,
    (inset.bottom - inset.top) / 2,
  );

  map.flyTo(map.unproject(map.project(here, zoom).add(offset), zoom), zoom);
}

function locateFailure(error: GeolocationPositionError): LocateStatus {
  switch (error.code) {
    case error.PERMISSION_DENIED:
      return 'blocked';
    case error.TIMEOUT:
      return 'timeout';
    default:
      return 'unavailable';
  }
}

function locateMessage(
  status: LocateStatus,
  labels: PracticesMapLabels,
): string | null {
  switch (status) {
    case 'blocked':
      return labels.locationBlocked;
    case 'timeout':
      return labels.locationTimeout;
    case 'unavailable':
      return labels.locationUnavailable;
    case 'unsupported':
      return labels.locationUnsupported;
    default:
      return null;
  }
}

function MapControlButton({
  label,
  icon,
  onClick,
  pressed,
  busy = false,
}: {
  label: string;
  icon: IconSvgElement;
  onClick: () => void;
  /** Set on a toggle; leave out for a plain action. */
  pressed?: boolean;
  busy?: boolean;
}) {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <Button
          type={'button'}
          variant={pressed ? 'default' : 'outline'}
          size={'icon'}
          shape={'pill'}
          className={'shadow-card'}
          aria-label={label}
          aria-pressed={pressed}
          aria-busy={busy}
          onClick={onClick}
        >
          <HugeiconsIcon
            icon={busy ? Loading03Icon : icon}
            size={16}
            strokeWidth={2}
            className={cn(busy && 'animate-spin')}
          />
        </Button>
      </TooltipTrigger>

      <TooltipContent side={'left'}>{label}</TooltipContent>
    </Tooltip>
  );
}

/**
 * The Leaflet map of practices: clustered favicon pins with an optional
 * quick save badge, a selection the parent owns, and its own control stack
 * in the bottom right corner. Fills its
 * parent. Loaded through `practices-map.tsx`, never imported directly,
 * because Leaflet needs `window`.
 */
export function PracticesMapCanvas({
  points,
  selectedId,
  onSelect,
  onBoundsChange,
  labels,
  inset = NO_INSET,
  className,
  onQuickSave,
  savedIds = NO_IDS,
  savingIds = NO_IDS,
}: PracticesMapProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const stateRef = useRef<MapState | null>(null);

  const [satellite, setSatellite] = useState(false);
  const [locateStatus, setLocateStatus] = useState<LocateStatus>('idle');

  const select = useEffectEvent((id: string | null) => {
    onSelect(id);
  });

  const quickSave = useEffectEvent((id: string) => {
    onQuickSave?.(id);
  });

  const emitBounds = useEffectEvent(() => {
    const bounds = stateRef.current?.map.getBounds();

    if (!bounds) return;

    onBoundsChange({
      south: bounds.getSouth(),
      west: bounds.getWest(),
      north: bounds.getNorth(),
      east: bounds.getEast(),
    });
  });

  // A cluster's accessible name, read when Leaflet draws the bubble so it
  // always uses the parent's current copy. Falls back to the bare count.
  const nameCluster = useEffectEvent(
    (count: number) => labels.clusterLabel?.(count) ?? count.toLocaleString(),
  );

  const fitView = useEffectEvent(
    (target: MappedPracticePoint[], animate: boolean) => {
      const map = stateRef.current?.map;

      if (!map) return;

      if (target.length === 0) {
        map.setView(DEFAULT_CENTER, DEFAULT_ZOOM, { animate });
        return;
      }

      map.fitBounds(
        L.latLngBounds(
          target.map((point): L.LatLngTuple => [
            point.latitude,
            point.longitude,
          ]),
        ),
        { ...viewPadding(inset), maxZoom: MAX_FIT_ZOOM, animate },
      );
    },
  );

  const reveal = useEffectEvent((pin: Pin) => {
    const state = stateRef.current;

    if (!state) return;

    const { map, cluster } = state;
    const padding = viewPadding(inset);

    const panIntoView = () => {
      // The zoom below can finish after the map is gone.
      if (stateRef.current !== state) return;

      map.panInside(pin.marker.getLatLng(), padding);
    };

    if (map.hasLayer(pin.marker)) {
      panIntoView();
    } else {
      // Inside a cluster, or far enough off screen to have been taken off
      // the map: zoom or pan until the pin itself is drawn.
      cluster.zoomToShowLayer(pin.marker, panIntoView);
    }
  });

  // The map itself, once.
  useEffect(() => {
    const container = containerRef.current;

    if (!container) return;

    const map = L.map(container, {
      center: DEFAULT_CENTER,
      zoom: DEFAULT_ZOOM,
      minZoom: MIN_ZOOM,
      maxZoom: MAX_ZOOM,
      zoomControl: false,
      attributionControl: false,
    });

    // Tile credits only, without Leaflet's own prefix.
    L.control.attribution({ prefix: false }).addTo(map);

    const cluster = createClusterGroup((count) => nameCluster(count));

    map.addLayer(cluster);

    stateRef.current = {
      map,
      cluster,
      userLayer: L.layerGroup().addTo(map),
      pins: new Map(),
      icons: new Map(),
      points: null,
      idsKey: null,
      selected: null,
      save: { enabled: false, saved: NO_IDS, saving: NO_IDS },
    };

    map.on('click', () => select(null));
    map.on('moveend', () => emitBounds());
    map.whenReady(() => emitBounds());

    const resizeObserver = new ResizeObserver(() => map.invalidateSize());

    resizeObserver.observe(container);

    // `error` does not bubble, so catch it on the way down: a favicon that
    // fails is removed, which lets the pin's dot show.
    const dropBrokenLogo = (event: Event) => {
      if (
        event.target instanceof HTMLImageElement &&
        event.target.classList.contains('practice-pin__logo')
      ) {
        event.target.remove();
      }
    };

    container.addEventListener('error', dropBrokenLogo, true);

    // Caught on the way down so the marker never sees the click: pressing
    // "+" saves without also selecting the practice. A check badge is not
    // caught, so clicking it selects the pin as usual.
    const saveFromBadge = (event: MouseEvent) => {
      if (!(event.target instanceof Element)) return;

      const badge = event.target.closest('.practice-pin__save--add');
      const id = badge
        ?.closest('[data-practice-id]')
        ?.getAttribute('data-practice-id');

      if (!id) return;

      event.stopPropagation();
      event.preventDefault();
      quickSave(id);
    };

    container.addEventListener('click', saveFromBadge, true);

    return () => {
      resizeObserver.disconnect();
      container.removeEventListener('error', dropBrokenLogo, true);
      container.removeEventListener('click', saveFromBadge, true);
      stateRef.current = null;
      map.remove();
    };
  }, []);

  // Base layer: the street map, or imagery while the toggle is on.
  useEffect(() => {
    const map = stateRef.current?.map;

    if (!map) return;

    const tiles = satellite ? SATELLITE_TILES : MAP_TILES;
    const layer = L.tileLayer(tiles.url, {
      attribution: tiles.attribution,
      maxZoom: MAX_ZOOM,
      maxNativeZoom: tiles.maxZoom,
      // Imagery keeps its colours; the street map is toned down in CSS.
      className: satellite ? undefined : 'practices-map__streets',
    }).addTo(map);

    return () => {
      layer.remove();
    };
  }, [satellite]);

  // Quick save badges follow the parent's saved and in-flight sets.
  const quickSaveEnabled = onQuickSave !== undefined;

  useEffect(() => {
    const state = stateRef.current;

    if (!state) return;

    state.save = {
      enabled: quickSaveEnabled,
      saved: savedIds,
      saving: savingIds,
    };
    refreshSaveBadges(state);
  }, [quickSaveEnabled, savedIds, savingIds]);

  // Pins, the highlight and the view. One effect so that a filter change and
  // a selection change arriving together cannot start two competing moves.
  useEffect(() => {
    const state = stateRef.current;

    if (!state) return;

    const firstPoints = state.points === null;
    const idsChanged =
      state.points !== points && syncPins(state, points, (id) => select(id));

    const target = applySelection(state, selectedId);

    if (idsChanged) fitView(points, !firstPoints && !target);
    if (target) reveal(target);
  }, [points, selectedId]);

  // Lift the tile credits clear of whatever the parent floats over the
  // bottom and right edges.
  useEffect(() => {
    const root = rootRef.current;

    if (!root) return;

    root.style.setProperty('--practices-map-inset-right', `${inset.right}px`);
    root.style.setProperty('--practices-map-inset-bottom', `${inset.bottom}px`);
  }, [inset.right, inset.bottom]);

  // Asked for on click, never on load: browsers show the permission prompt
  // only once, and a prompt with no context is the one people deny.
  function locate() {
    if (locateStatus === 'locating') return;

    if (!('geolocation' in navigator)) {
      setLocateStatus('unsupported');
      return;
    }

    setLocateStatus('locating');

    navigator.geolocation.getCurrentPosition(
      (position) => {
        const state = stateRef.current;

        if (!state) return; // unmounted while waiting

        setLocateStatus('idle');
        showUserLocation(state, position, labels.yourLocation, inset);
      },
      (error) => {
        if (!stateRef.current) return; // unmounted while waiting

        setLocateStatus(locateFailure(error));
      },
      { enableHighAccuracy: false, timeout: 10_000, maximumAge: 60_000 },
    );
  }

  const message = locateMessage(locateStatus, labels);

  return (
    <div
      ref={rootRef}
      className={cn('practices-map relative isolate h-full w-full', className)}
    >
      <div ref={containerRef} className={'z-0 h-full w-full'} />

      <TooltipProvider delayDuration={200}>
        <div
          className={'absolute z-[1001] flex flex-col gap-2'}
          style={{
            right: inset.right + CONTROLS_MARGIN,
            bottom: inset.bottom + CONTROLS_BOTTOM,
          }}
        >
          <MapControlButton
            label={labels.zoomIn}
            icon={Add01Icon}
            onClick={() => stateRef.current?.map.zoomIn()}
          />

          <MapControlButton
            label={labels.zoomOut}
            icon={MinusSignIcon}
            onClick={() => stateRef.current?.map.zoomOut()}
          />

          <MapControlButton
            label={labels.myLocation}
            icon={Gps01Icon}
            busy={locateStatus === 'locating'}
            onClick={locate}
          />

          <MapControlButton
            label={labels.satellite}
            icon={Satellite01Icon}
            pressed={satellite}
            onClick={() => setSatellite((on) => !on)}
          />
        </div>
      </TooltipProvider>

      <p
        role={'status'}
        className={cn(
          message
            ? 'bg-card text-foreground shadow-card absolute z-[1001] flex max-w-64 items-start gap-2 rounded-md border px-3 py-2 text-xs'
            : 'sr-only',
        )}
        style={
          message
            ? {
                right: inset.right + CONTROLS_MARGIN + CONTROLS_GUTTER,
                bottom: inset.bottom + CONTROLS_BOTTOM,
              }
            : undefined
        }
      >
        {message ? (
          <span
            aria-hidden={true}
            className={'bg-destructive mt-1 size-1.5 shrink-0 rounded-full'}
          />
        ) : null}

        {message}
      </p>
    </div>
  );
}
