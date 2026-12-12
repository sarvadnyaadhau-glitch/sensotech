export type SatellitePosition = [number, number];
export type SatelliteGeometry =
  | { type: "Polygon"; coordinates: SatellitePosition[][] }
  | { type: "MultiPolygon"; coordinates: SatellitePosition[][][] };

export const SATELLITE_FARM_IDS = new Set(["mauli", "sarvadnya", "kranti", "mauli-training"]);
export const MAX_BOUNDARY_VERTICES = 200;
export const MAX_PRIVATE_METADATA_BYTES = 7_200;

function isPosition(value: unknown): value is number[] {
  return (
    Array.isArray(value) &&
    value.length >= 2 &&
    typeof value[0] === "number" &&
    Number.isFinite(value[0]) &&
    value[0] >= -180 &&
    value[0] <= 180 &&
    typeof value[1] === "number" &&
    Number.isFinite(value[1]) &&
    value[1] >= -90 &&
    value[1] <= 90
  );
}

function roundCoordinate(value: number): number {
  return Math.round(value * 1_000_000) / 1_000_000;
}

function normalizeRing(value: unknown): SatellitePosition[] | null {
  if (!Array.isArray(value) || value.length < 3 || !value.every(isPosition)) {
    return null;
  }

  const points: SatellitePosition[] = value.map((position) => [
    roundCoordinate(position[0]),
    roundCoordinate(position[1]),
  ]);
  const first = points[0];
  const last = points[points.length - 1];

  if (first[0] !== last[0] || first[1] !== last[1]) {
    points.push([first[0], first[1]]);
  }

  if (points.length < 4) return null;

  const distinct = new Set(
    points.slice(0, -1).map((point) => point[0] + "," + point[1]),
  );
  let twiceArea = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const current = points[index];
    const next = points[index + 1];
    twiceArea += current[0] * next[1] - next[0] * current[1];
  }
  return distinct.size >= 3 && Math.abs(twiceArea) > 1e-12 ? points : null;
}

function countVertices(geometry: SatelliteGeometry): number {
  const polygons =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.coordinates;
  return polygons.reduce(
    (total, polygon) =>
      total +
      polygon.reduce((ringTotal, ring) => ringTotal + Math.max(0, ring.length - 1), 0),
    0,
  );
}

function hasReasonableExtent(geometry: SatelliteGeometry): boolean {
  const polygons =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.coordinates;
  const points = polygons.flat(2);
  const longitudes = points.map((point) => point[0]);
  const latitudes = points.map((point) => point[1]);
  const longitudeSpan = Math.max(...longitudes) - Math.min(...longitudes);
  const latitudeSpan = Math.max(...latitudes) - Math.min(...latitudes);

  // A farm boundary should not span more than roughly 25 km in either axis.
  // This also prevents accidental world-scale processing requests.
  return longitudeSpan <= 0.25 && latitudeSpan <= 0.25;
}

export function normalizeSatelliteGeometry(value: unknown): SatelliteGeometry | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;

  if (candidate.type === "Feature") {
    return normalizeSatelliteGeometry(candidate.geometry);
  }

  if (candidate.type === "FeatureCollection" && Array.isArray(candidate.features)) {
    const geometries = candidate.features
      .filter((feature) => feature && typeof feature === "object")
      .map((feature) =>
        normalizeSatelliteGeometry((feature as Record<string, unknown>).geometry),
      )
      .filter((geometry): geometry is SatelliteGeometry => geometry !== null);

    if (geometries.length === 0) return null;
    const polygons = geometries.flatMap((geometry) =>
      geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates,
    );
    const merged: SatelliteGeometry =
      polygons.length === 1
        ? { type: "Polygon", coordinates: polygons[0] }
        : { type: "MultiPolygon", coordinates: polygons };
    return countVertices(merged) <= MAX_BOUNDARY_VERTICES && hasReasonableExtent(merged)
      ? merged
      : null;
  }

  let normalized: SatelliteGeometry | null = null;

  if (candidate.type === "Polygon" && Array.isArray(candidate.coordinates)) {
    const rings = candidate.coordinates.map(normalizeRing);
    if (rings.length === 0 || rings.some((ring) => ring === null)) return null;
    normalized = { type: "Polygon", coordinates: rings as SatellitePosition[][] };
  } else if (
    candidate.type === "MultiPolygon" &&
    Array.isArray(candidate.coordinates)
  ) {
    const polygons = candidate.coordinates.map((polygon) => {
      if (!Array.isArray(polygon)) return null;
      const rings = polygon.map(normalizeRing);
      if (rings.length === 0 || rings.some((ring) => ring === null)) return null;
      return rings as SatellitePosition[][];
    });
    if (polygons.length === 0 || polygons.some((polygon) => polygon === null)) {
      return null;
    }
    normalized = {
      type: "MultiPolygon",
      coordinates: polygons as SatellitePosition[][][],
    };
  }

  if (
    !normalized ||
    countVertices(normalized) > MAX_BOUNDARY_VERTICES ||
    !hasReasonableExtent(normalized)
  ) {
    return null;
  }

  return normalized;
}

export function isAllowedSatelliteFarmId(value: string): boolean {
  return SATELLITE_FARM_IDS.has(value);
}

export function serializedMetadataBytes(value: unknown): number {
  return Buffer.byteLength(JSON.stringify(value), "utf8");
}

export function countSatelliteVertices(geometry: SatelliteGeometry): number {
  return countVertices(geometry);
}
