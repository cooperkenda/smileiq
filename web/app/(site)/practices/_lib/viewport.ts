import {
  type MapBounds,
  type MappedPracticePoint,
  OWNERSHIP_TYPES,
  type OwnershipSummary,
  type OwnershipType,
  type PracticePoint,
} from './practice-point';

/**
 * Pure helpers between the loaded points and what the map viewport shows.
 * Client-safe: no server imports, no Leaflet.
 */

function isMapped(point: PracticePoint): point is MappedPracticePoint {
  return Number.isFinite(point.latitude) && Number.isFinite(point.longitude);
}

/** The points that can be drawn: both coordinates present and finite. */
export function toMappedPoints(points: PracticePoint[]): MappedPracticePoint[] {
  return points.filter(isMapped);
}

/** Wrap a longitude into [-180, 180). */
function wrapLongitude(longitude: number): number {
  return ((((longitude + 180) % 360) + 360) % 360) - 180;
}

/**
 * The points inside the visible rectangle, edges included.
 *
 * Longitude needs care. A view across the antimeridian arrives either with
 * west greater than east (170 to -170) or, from Leaflet, unwrapped (170 to
 * 190). Both are wrapped into one range first, and a view at least a full
 * turn wide shows every longitude.
 */
export function pointsInBounds(
  points: MappedPracticePoint[],
  bounds: MapBounds,
): MappedPracticePoint[] {
  const { south, north } = bounds;
  const wholeWorld = bounds.east - bounds.west >= 360;
  const west = wrapLongitude(bounds.west);
  const east = wrapLongitude(bounds.east);
  const crossesAntimeridian = west > east;

  return points.filter((point) => {
    if (point.latitude < south || point.latitude > north) return false;
    if (wholeWorld) return true;

    const longitude = wrapLongitude(point.longitude);

    return crossesAntimeridian
      ? longitude >= west || longitude <= east
      : longitude >= west && longitude <= east;
  });
}

function zeroPerOwnership(): Record<OwnershipType, number> {
  return { independent: 0, group: 0, dso: 0, unknown: 0 };
}

/** Ownership mix of a set of points: counts, and each as a share of all. */
export function summarizeOwnership(
  points: Pick<PracticePoint, 'ownershipType'>[],
): OwnershipSummary {
  const counts = zeroPerOwnership();

  for (const point of points) {
    counts[point.ownershipType] += 1;
  }

  const total = points.length;
  const shares = zeroPerOwnership();

  // An empty set keeps every share at zero rather than dividing by zero.
  if (total > 0) {
    for (const type of OWNERSHIP_TYPES) {
      shares[type] = counts[type] / total;
    }
  }

  return { total, counts, shares };
}
