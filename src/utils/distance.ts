export interface Coordinates {
  latitude: number;
  longitude: number;
}

export const DEFAULT_NEARBY_RADIUS_METERS = 100;

const EARTH_RADIUS_METERS = 6_371_000;

function toRadians(degrees: number): number {
  return (degrees * Math.PI) / 180;
}

function hasValidCoordinates<
  T extends { latitude: number | null; longitude: number | null },
>(item: T): item is T & Coordinates {
  return (
    item.latitude !== null &&
    item.longitude !== null &&
    Number.isFinite(item.latitude) &&
    Number.isFinite(item.longitude) &&
    item.latitude >= -90 &&
    item.latitude <= 90 &&
    item.longitude >= -180 &&
    item.longitude <= 180
  );
}

/**
 * Calculates the great-circle distance in meters between two geographic coordinates
 * using the Haversine formula.
 */
export function calculateDistanceMeters(a: Coordinates, b: Coordinates): number {
  const dLat = toRadians(b.latitude - a.latitude);
  const dLon = toRadians(b.longitude - a.longitude);

  const lat1 = toRadians(a.latitude);
  const lat2 = toRadians(b.latitude);

  const sinDLat = Math.sin(dLat / 2);
  const sinDLon = Math.sin(dLon / 2);

  const h =
    sinDLat * sinDLat +
    Math.cos(lat1) * Math.cos(lat2) * sinDLon * sinDLon;
  const clampedH = Math.min(1, Math.max(0, h));
  const centralAngle = 2 * Math.atan2(Math.sqrt(clampedH), Math.sqrt(1 - clampedH));

  return EARTH_RADIUS_METERS * centralAngle;
}

/**
 * Formats a distance in meters into a compact Spanish string, e.g. "85 m" or "1.4 km".
 */
export function formatDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters < 0) {
    return '0 m';
  }

  if (meters < 1000) {
    return `${Math.round(meters)} m`;
  }

  const km = meters / 1000;
  return km >= 10 ? `${Math.round(km)} km` : `${km.toFixed(1)} km`;
}

/**
 * Finds the nearest place with valid coordinates within `maxRadiusMeters`.
 * Returns `null` if no place qualifies.
 */
export function findNearestPlace<
  T extends { latitude: number | null; longitude: number | null },
>(
  places: readonly T[],
  userCoords: Coordinates,
  maxRadiusMeters: number = DEFAULT_NEARBY_RADIUS_METERS
): { place: T; distanceMeters: number } | null {
  let nearest: { place: T; distanceMeters: number } | null = null;

  for (const place of places) {
    if (!hasValidCoordinates(place)) {
      continue;
    }

    const distanceMeters = calculateDistanceMeters(userCoords, {
      latitude: place.latitude,
      longitude: place.longitude,
    });

    if (distanceMeters > maxRadiusMeters) {
      continue;
    }

    if (nearest === null || distanceMeters < nearest.distanceMeters) {
      nearest = { place, distanceMeters };
    }
  }

  return nearest;
}

/**
 * Sorts places by ascending distance from `userCoords`.
 * Places without valid coordinates always appear at the end, ordered by `updatedAt` DESC.
 */
export function sortPlacesByNearest<
  T extends { latitude: number | null; longitude: number | null; updatedAt: number },
>(
  places: readonly T[],
  userCoords: Coordinates
): Array<T & { distanceMeters: number | null }> {
  const withDistance = places.map((place) => {
    const distanceMeters = hasValidCoordinates(place)
      ? calculateDistanceMeters(userCoords, {
          latitude: place.latitude,
          longitude: place.longitude,
        })
      : null;

    return {
      ...place,
      distanceMeters,
    };
  });

  withDistance.sort((a, b) => {
    const aHas = a.distanceMeters !== null;
    const bHas = b.distanceMeters !== null;

    if (aHas && bHas) {
      const diff = (a.distanceMeters ?? 0) - (b.distanceMeters ?? 0);
      if (diff !== 0) {
        return diff;
      }
      return b.updatedAt - a.updatedAt;
    }

    if (aHas) return -1;
    if (bHas) return 1;

    return b.updatedAt - a.updatedAt;
  });

  return withDistance;
}
