import type { MarketArea, MarketClinic } from './types';

/**
 * Supply against population for one market. Pure and synchronous, so it runs
 * in the browser when the catchment changes and can be lifted into SQL
 * unchanged once the data lives in PostGIS.
 *
 * The method is a two-step floating catchment area (2SFCA), the standard way
 * to turn provider points and population polygons into a provider to
 * population ratio without the answer depending on where area borders happen
 * to fall:
 *
 *   1. Each clinic's supply is spread over everyone who has it in reach
 *      (1 clinic / residents in reach).
 *   2. Each area's access is the sum of those shares for every clinic in its
 *      reach: clinics per resident, counting the competition for each clinic.
 *
 * Reach depends on where people live. City residents choose among clinics a
 * short drive away. Rural residents drive into the nearest town and choose
 * among its clinics, so their reach is the distance to the nearest clinic
 * plus the city radius, capped at the rural radius. A flat rural radius would
 * credit someone on a farm outside a city with every clinic in that city, and
 * the countryside around every city would look the best served place in the
 * market. The same "who can reach whom" relation drives both steps, the
 * clinic ratings and the candidate sites, so the numbers agree.
 */

export type Setting = 'urban' | 'rural';

/** How far residents travel to a clinic, by where they live. */
export interface Catchment {
  /** City and town residents' choice radius. */
  urbanKm: number;
  /** The farthest rural residents are assumed to drive. */
  ruralKm: number;
}

export const CATCHMENT_PRESETS = {
  tight: { urbanKm: 2, ruralKm: 15 },
  standard: { urbanKm: 3, ruralKm: 25 },
  wide: { urbanKm: 5, ruralKm: 40 },
} as const satisfies Record<string, Catchment>;

export type CatchmentKey = keyof typeof CATCHMENT_PRESETS;

export const CATCHMENT_KEYS = Object.keys(CATCHMENT_PRESETS) as CatchmentKey[];

export const DEFAULT_CATCHMENT: CatchmentKey = 'standard';

export function isCatchmentKey(value: string): value is CatchmentKey {
  return value in CATCHMENT_PRESETS;
}

/**
 * Residents per km² from which a place counts as urban: Statistics Canada's
 * population centre threshold (the US Census Bureau's urban threshold is
 * close, at about 425 housing units per square mile).
 */
export const URBAN_DENSITY = 400;

/**
 * Radius of the neighbourhood whose density also decides the setting, so a
 * commercial or industrial area inside a city still counts as urban.
 */
const SETTING_DISC_KM = 2;

/** Competition levels, least competition first. */
export const COMPETITION_LEVELS = [
  'veryLow',
  'low',
  'average',
  'high',
  'veryHigh',
] as const;

export type CompetitionLevel = (typeof COMPETITION_LEVELS)[number];

/** Below this many clinics in a setting, rate against the whole market. */
const MIN_PEERS = 20;

/** A practice this close to a mapped clinic is taken to be that clinic. */
const MATCH_KM = 0.15;

export interface AreaStats {
  setting: Setting;
  /** How far this area's residents reach, in whole km. */
  reachKm: number;
  /** Residents per km²; 0 for unpopulated areas. */
  density: number;
  /** Clinics within reach of the area's point. */
  clinicsNear: number;
  /** 2SFCA access: clinics per 10,000 residents, competition adjusted. */
  access: number;
  /** access ÷ market average. Null for areas with no residents. */
  ratio: number | null;
  /**
   * Residents this area would need "covered" to reach the market average
   * access: pop × max(0, 1 − ratio). Zero at or above average.
   */
  unserved: number;
}

/** A clinic's competitive position. */
export interface ClinicStats {
  setting: Setting;
  /** The setting's radius around the clinic, used for `clinicsNear`. */
  reachKm: number;
  /** Residents who have this clinic in reach. */
  popNear: number;
  /** Clinics within `reachKm` of this one, itself included. */
  clinicsNear: number;
  /**
   * Residents per clinic: every resident is split evenly across the clinics
   * in their reach, and this is the clinic's total. The rating's basis.
   */
  patientBase: number;
  /**
   * Percentile of `patientBase` among `peers`, 0 to 100. Higher means more
   * residents per clinic, so less competition.
   */
  score: number;
  /** Clinics the score compares against. */
  peers: Setting | 'all';
  level: CompetitionLevel;
}

/** A practice from our database to rate. */
export interface PracticeInput {
  lat: number;
  lng: number;
  /**
   * Index into `clinics` of the mapped clinic this practice is known to be.
   * Without it, a clinic within 150 m is taken to be the practice.
   */
  clinicIndex?: number;
}

/** A practice from our database, rated as if it were a mapped clinic. */
export interface PracticeRating extends ClinicStats {
  /**
   * True when the practice is a mapped clinic and takes its stats. When
   * false, the practice is rated as one more clinic at its location.
   */
  matched: boolean;
  /** Index into `clinics` of that mapped clinic, or null. */
  clinicIndex: number | null;
}

export type Bearing = 'N' | 'NE' | 'E' | 'SE' | 'S' | 'SW' | 'W' | 'NW';

/** A candidate location for a new clinic. */
export interface CandidateSite {
  /** Index of the area whose point is the candidate location. */
  areaIndex: number;
  lat: number;
  lng: number;
  csd: string;
  setting: Setting;
  /** Reach of the residents at the site, in whole km. */
  reachKm: number;
  /** Distance and compass direction from the market's population centre. */
  kmFromCentre: number;
  bearing: Bearing;
  /** Under-served residents who would have the site in reach. */
  unservedNear: number;
  /** Residents who would have the site in reach. */
  popNear: number;
  /** Clinics within the site's own reach. */
  clinicsNear: number;
  /**
   * Clinics the catchment could add before reaching the market average
   * access: unservedNear × marketPer10k / 10,000.
   */
  clinicGap: number;
}

export interface MarketAnalysis {
  catchment: Catchment;
  population: number;
  clinicCount: number;
  /** Population-weighted mean access: the benchmark `ratio` is relative to. */
  marketPer10k: number;
  /** Residents living in areas below LOW_ACCESS_RATIO × market average. */
  lowAccessPop: number;
  /** One entry per area, in the order the areas were given. */
  areas: AreaStats[];
  /** One entry per clinic, in the order the clinics were given. */
  clinics: ClinicStats[];
  /** One entry per practice, in the order the practices were given. */
  practices: PracticeRating[];
  /** Best distinct catchments for a new clinic, strongest first. */
  sites: CandidateSite[];
}

/** Areas under half the market average access count as under-supplied. */
export const LOW_ACCESS_RATIO = 0.5;

const SITE_LIMIT = 10;
const KM_PER_DEG_LAT = 110.574;
const KM_PER_DEG_LNG_AT_EQUATOR = 111.32;

/** Counter-clockwise from east, one per 45° octant of `Math.atan2`. */
const BEARINGS: Bearing[] = ['E', 'NE', 'N', 'NW', 'W', 'SW', 'S', 'SE'];

/** Eight-point compass direction of the offset (dx east, dy north). */
function bearingOf(dx: number, dy: number): Bearing {
  const octant = Math.round(Math.atan2(dy, dx) / (Math.PI / 4));

  return BEARINGS[(octant + 8) % 8] ?? 'E';
}

interface Point {
  x: number;
  y: number;
}

function distance2(a: Point, b: Point): number {
  const dx = a.x - b.x;
  const dy = a.y - b.y;

  return dx * dx + dy * dy;
}

/**
 * Project lng/lat onto a flat km grid centred on the market. Accurate to
 * about 1% across a province, and it turns every distance test into a
 * squared-difference compare.
 */
function projector(areas: MarketArea[]): (lng: number, lat: number) => Point {
  const meanLat =
    areas.reduce((sum, area) => sum + area.c[1], 0) / Math.max(1, areas.length);
  const kmPerDegLng =
    KM_PER_DEG_LNG_AT_EQUATOR * Math.cos((meanLat * Math.PI) / 180);

  return (lng, lat) => ({ x: lng * kmPerDegLng, y: lat * KM_PER_DEG_LAT });
}

/**
 * Buckets points into square cells, so "everything within r" only looks at
 * the 3 × 3 cells around a point. Every query radius must be at most the
 * cell size.
 */
class Grid<T extends Point> {
  private readonly cells = new Map<string, T[]>();
  private readonly size: number;

  constructor(items: T[], size: number) {
    this.size = size;

    for (const item of items) {
      const key = this.key(
        Math.floor(item.x / size),
        Math.floor(item.y / size),
      );
      const cell = this.cells.get(key);

      if (cell) cell.push(item);
      else this.cells.set(key, [item]);
    }
  }

  private key(cx: number, cy: number) {
    return `${cx}:${cy}`;
  }

  /** Every item in the cells around `p`: a superset of those within `size`. */
  forEachNear(p: Point, visit: (item: T) => void) {
    const cx = Math.floor(p.x / this.size);
    const cy = Math.floor(p.y / this.size);

    for (let dx = -1; dx <= 1; dx++) {
      for (let dy = -1; dy <= 1; dy++) {
        const cell = this.cells.get(this.key(cx + dx, cy + dy));

        if (cell) for (const item of cell) visit(item);
      }
    }
  }
}

/** Percentile of `value` in ascending `sorted`, ties counted half. */
function percentile(value: number, sorted: number[]): number {
  if (sorted.length === 0) return 50;

  let below = 0;
  let equal = 0;

  for (const other of sorted) {
    if (other < value) below++;
    else if (other === value) equal++;
    else break;
  }

  return Math.round(((below + equal / 2) / sorted.length) * 100);
}

export function competitionLevel(score: number): CompetitionLevel {
  if (score >= 80) return 'veryLow';
  if (score >= 60) return 'low';
  if (score >= 40) return 'average';
  if (score >= 20) return 'high';

  return 'veryHigh';
}

export function analyseMarket(
  areas: MarketArea[],
  clinics: MarketClinic[],
  catchment: Catchment,
  practices: PracticeInput[] = [],
): MarketAnalysis {
  const project = projector(areas);
  const reachOf = (setting: Setting) =>
    setting === 'urban' ? catchment.urbanKm : catchment.ruralKm;
  const cellKm = Math.max(
    catchment.urbanKm,
    catchment.ruralKm,
    SETTING_DISC_KM,
    MATCH_KM,
  );

  const areaNodes = areas.map((area, index) => ({
    index,
    area,
    ...project(area.c[0], area.c[1]),
    density: area.pop > 0 && area.km2 > 0 ? area.pop / area.km2 : 0,
    setting: 'rural' as Setting,
    reachKm: 0,
    reach2: 0,
    clinicsNear: 0,
    access: 0,
    unserved: 0,
  }));
  const areaGrid = new Grid(areaNodes, cellKm);

  const clinicNodes = clinics.map((clinic) => ({
    ...project(clinic.lng, clinic.lat),
    popNear: 0,
    patientBase: 0,
  }));
  const clinicGrid = new Grid(clinicNodes, cellKm);

  const disc2 = SETTING_DISC_KM * SETTING_DISC_KM;
  const discKm2 = Math.PI * disc2;

  /** Urban if the place itself or its neighbourhood is dense enough. */
  const settingAt = (p: Point, ownDensity: number): Setting => {
    if (ownDensity >= URBAN_DENSITY) return 'urban';

    let pop = 0;

    areaGrid.forEachNear(p, (node) => {
      if (distance2(p, node) <= disc2) pop += node.area.pop;
    });

    return pop / discKm2 >= URBAN_DENSITY ? 'urban' : 'rural';
  };

  /** Density of the nearest area: a stand-in for "the area it sits in". */
  const densityAt = (p: Point): number => {
    let best = Infinity;
    let density = 0;

    areaGrid.forEachNear(p, (node) => {
      const d2 = distance2(p, node);

      if (d2 < best) {
        best = d2;
        density = node.density;
      }
    });

    return density;
  };

  const rural2 = catchment.ruralKm * catchment.ruralKm;

  for (const node of areaNodes) {
    node.setting = settingAt(node, node.density);
    node.reachKm = catchment.urbanKm;

    if (node.setting === 'rural') {
      let nearest2 = Infinity;

      clinicGrid.forEachNear(node, (clinic) => {
        nearest2 = Math.min(nearest2, distance2(node, clinic));
      });

      node.reachKm =
        nearest2 <= rural2
          ? Math.min(catchment.ruralKm, Math.sqrt(nearest2) + catchment.urbanKm)
          : catchment.ruralKm;
    }

    node.reach2 = node.reachKm * node.reachKm;
  }

  // Step 1: residents who have each clinic in reach, and how many clinics
  // each area reaches.
  for (const node of areaNodes) {
    if (node.area.pop === 0) continue;

    clinicGrid.forEachNear(node, (clinic) => {
      if (distance2(node, clinic) > node.reach2) return;

      node.clinicsNear++;
      clinic.popNear += node.area.pop;
    });
  }

  // Step 2: each area's access is the sum of the per-resident share of every
  // clinic in reach; each clinic's patient base is its even split of every
  // area that reaches it.
  for (const node of areaNodes) {
    if (node.area.pop === 0 || node.clinicsNear === 0) continue;

    const share = node.area.pop / node.clinicsNear;

    clinicGrid.forEachNear(node, (clinic) => {
      if (distance2(node, clinic) > node.reach2) return;

      if (clinic.popNear > 0) node.access += 10_000 / clinic.popNear;

      clinic.patientBase += share;
    });
  }

  let population = 0;
  let weightedAccess = 0;
  let sumX = 0;
  let sumY = 0;

  for (const node of areaNodes) {
    population += node.area.pop;
    weightedAccess += node.area.pop * node.access;
    sumX += node.area.pop * node.x;
    sumY += node.area.pop * node.y;
  }

  const marketPer10k = population > 0 ? weightedAccess / population : 0;

  // Population-weighted centre: where the average resident lives.
  const centre: Point = {
    x: population > 0 ? sumX / population : 0,
    y: population > 0 ? sumY / population : 0,
  };

  let lowAccessPop = 0;

  const areaStats: AreaStats[] = areaNodes.map((node) => {
    const populated = node.area.pop > 0;
    const ratio =
      populated && marketPer10k > 0 ? node.access / marketPer10k : null;

    node.unserved = ratio == null ? 0 : node.area.pop * Math.max(0, 1 - ratio);

    if (ratio != null && ratio < LOW_ACCESS_RATIO) {
      lowAccessPop += node.area.pop;
    }

    return {
      setting: node.setting,
      reachKm: Math.round(node.reachKm),
      density: node.density,
      clinicsNear: node.clinicsNear,
      access: node.access,
      ratio,
      unserved: node.unserved,
    };
  });

  // Clinic ratings: setting, nearby competitors, and the percentile of the
  // patient base among clinics in the same setting.
  const clinicSettings = clinicNodes.map((clinic) =>
    settingAt(clinic, densityAt(clinic)),
  );

  const clinicsWithin = (p: Point, reachKm: number) => {
    const r2 = reachKm * reachKm;
    let count = 0;

    clinicGrid.forEachNear(p, (other) => {
      if (distance2(p, other) <= r2) count++;
    });

    return count;
  };

  const peerValues: Record<Setting | 'all', number[]> = {
    urban: [],
    rural: [],
    all: [],
  };

  clinicNodes.forEach((clinic, index) => {
    const setting = clinicSettings[index] ?? 'rural';

    peerValues[setting].push(clinic.patientBase);
    peerValues.all.push(clinic.patientBase);
  });

  for (const values of Object.values(peerValues)) values.sort((a, b) => a - b);

  const rate = (
    setting: Setting,
    p: Point,
    popNear: number,
    clinicsNear: number,
    patientBase: number,
  ): ClinicStats => {
    const peers = peerValues[setting].length >= MIN_PEERS ? setting : 'all';
    const score = percentile(patientBase, peerValues[peers]);

    return {
      setting,
      reachKm: reachOf(setting),
      popNear,
      clinicsNear,
      patientBase,
      score,
      peers,
      level: competitionLevel(score),
    };
  };

  const clinicStats: ClinicStats[] = clinicNodes.map((clinic, index) => {
    const setting = clinicSettings[index] ?? 'rural';

    return rate(
      setting,
      clinic,
      clinic.popNear,
      clinicsWithin(clinic, reachOf(setting)),
      clinic.patientBase,
    );
  });

  // Our own practices: take the stats of the mapped clinic they are (a known
  // link, else the nearest within 150 m), or rate them as one more clinic at
  // their location.
  const indexOfClinic = new Map(clinicNodes.map((clinic, i) => [clinic, i]));
  const match2 = MATCH_KM * MATCH_KM;

  const practiceRatings: PracticeRating[] = practices.map((practice) => {
    const p = project(practice.lng, practice.lat);

    let matchedIndex = practice.clinicIndex;

    if (matchedIndex === undefined) {
      let nearest: (typeof clinicNodes)[number] | null = null;
      let best = match2;

      clinicGrid.forEachNear(p, (clinic) => {
        const d2 = distance2(p, clinic);

        if (d2 <= best) {
          best = d2;
          nearest = clinic;
        }
      });

      matchedIndex = nearest ? indexOfClinic.get(nearest) : undefined;
    }

    const matchedStats =
      matchedIndex === undefined ? undefined : clinicStats[matchedIndex];

    if (matchedIndex !== undefined && matchedStats) {
      return { ...matchedStats, matched: true, clinicIndex: matchedIndex };
    }

    const setting = settingAt(p, densityAt(p));
    let popNear = 0;
    let patientBase = 0;

    areaGrid.forEachNear(p, (node) => {
      if (node.area.pop === 0 || distance2(p, node) > node.reach2) return;

      popNear += node.area.pop;
      patientBase += node.area.pop / (node.clinicsNear + 1);
    });

    return {
      ...rate(
        setting,
        p,
        popNear,
        clinicsWithin(p, reachOf(setting)) + 1,
        patientBase,
      ),
      matched: false,
      clinicIndex: null,
    };
  });

  // Candidate sites: every populated area's point, scored by the under-served
  // residents who would have a clinic there in reach.
  const candidates: (CandidateSite & Point)[] = [];

  for (const node of areaNodes) {
    if (node.area.pop === 0) continue;

    let unservedNear = 0;
    let popNear = 0;

    areaGrid.forEachNear(node, (other) => {
      if (distance2(node, other) > other.reach2) return;

      unservedNear += other.unserved;
      popNear += other.area.pop;
    });

    if (unservedNear <= 0) continue;

    candidates.push({
      x: node.x,
      y: node.y,
      areaIndex: node.index,
      lng: node.area.c[0],
      lat: node.area.c[1],
      csd: node.area.csd,
      setting: node.setting,
      reachKm: Math.round(node.reachKm),
      kmFromCentre: Math.hypot(node.x - centre.x, node.y - centre.y),
      bearing: bearingOf(node.x - centre.x, node.y - centre.y),
      unservedNear,
      popNear,
      clinicsNear: node.clinicsNear,
      clinicGap: (unservedNear * marketPer10k) / 10_000,
    });
  }

  candidates.sort((a, b) => b.unservedNear - a.unservedNear);

  // Keep the strongest candidate per catchment: neighbouring areas score
  // almost identically, and ten pins on one block is one answer, not ten.
  const picked: (CandidateSite & Point)[] = [];

  for (const candidate of candidates) {
    if (picked.length >= SITE_LIMIT) break;

    const overlaps = picked.some((site) => {
      const reach = Math.max(site.reachKm, candidate.reachKm);

      return distance2(candidate, site) <= reach * reach;
    });

    if (!overlaps) picked.push(candidate);
  }

  return {
    catchment,
    population,
    clinicCount: clinics.length,
    marketPer10k,
    lowAccessPop,
    areas: areaStats,
    clinics: clinicStats,
    practices: practiceRatings,
    sites: picked.map(({ x: _x, y: _y, ...site }) => site),
  };
}

/**
 * Class breaks that put an equal number of values in each class. The caller
 * leaves zeros out; duplicates collapse so no class is empty.
 */
export function quantileBreaks(values: number[], classes: number): number[] {
  const sorted = values.filter((v) => Number.isFinite(v)).sort((a, b) => a - b);
  const breaks: number[] = [];

  for (let k = 1; k < classes; k++) {
    const value = sorted[Math.floor((k * sorted.length) / classes)];
    const last = breaks[breaks.length - 1];

    if (value !== undefined && (last === undefined || value > last)) {
      breaks.push(value);
    }
  }

  return breaks;
}

/** Index of the class `value` falls in, given ascending class breaks. */
export function classIndex(value: number, breaks: number[]): number {
  let index = 0;

  for (const lowerBound of breaks) {
    if (value < lowerBound) break;

    index++;
  }

  return index;
}
