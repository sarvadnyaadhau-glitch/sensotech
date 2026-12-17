import type { SatelliteGeometry } from "./satellite-geometry";

/**
 * NASA GIBS visual layers are public browse imagery. They provide regional context,
 * not farm-scale spectral measurements. The layer's native resolution is retained
 * in the catalogue so the UI and AI can explain this limitation.
 */
export const NASA_GIBS_LAYERS = [
  {
    id: "modis-terra-true-color",
    layerId: "MODIS_Terra_CorrectedReflectance_TrueColor",
    label: "MODIS Terra · True colour",
    description: "Daily regional optical context",
    resolution: "250 m",
    limitation: "A 250 m pixel covers 6.25 hectares. Small farms may occupy only part of one pixel; use this for regional context, not field-level diagnosis.",
    format: "image/jpeg",
  },
  {
    id: "modis-aqua-true-color",
    layerId: "MODIS_Aqua_CorrectedReflectance_TrueColor",
    label: "MODIS Aqua · True colour",
    description: "Afternoon regional optical context",
    resolution: "250 m",
    limitation: "A 250 m pixel covers 6.25 hectares. Small farms may occupy only part of one pixel; use this for regional context, not field-level diagnosis.",
    format: "image/jpeg",
  },
  {
    id: "viirs-snpp-true-color",
    layerId: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
    label: "VIIRS SNPP · True colour",
    description: "Daily regional optical context",
    resolution: "375 m",
    limitation: "This coarse browse image is useful for regional context only. It cannot resolve individual small farms or diagnose crop stress within a field.",
    format: "image/jpeg",
  },
  {
    id: "landsat-8-9-hls-l30",
    layerId: "HLS_L30_Nadir_BRDF_Adjusted_Reflectance",
    label: "Landsat 8/9 · HLS L30 reflectance",
    description: "30 m · Harmonized surface reflectance",
    resolution: "30 m",
    limitation: "HLS L30 is a 30 m harmonized surface-reflectance product derived from Landsat 8/9. A 30 m pixel covers 900 m², so a one-acre field contains only about 4–5 pixels. Use it for broad field patterns, not plant-level diagnosis or exact fertilizer decisions.",
    format: "image/jpeg",
  },
  {
    id: "modis-terra-ndvi-8day",
    layerId: "MODIS_Terra_NDVI_8Day",
    label: "MODIS Terra · NDVI (8-day)",
    description: "250 m · Regional vegetation trend",
    resolution: "250 m",
    limitation: "This 8-day NDVI product is regional context. A 250 m pixel covers 6.25 hectares and is too coarse to diagnose most small farms individually.",
    format: "image/png",
  },
  {
    id: "modis-terra-land-surface-temp",
    layerId: "MODIS_Terra_Land_Surface_Temp_Day",
    label: "MODIS Terra · Daytime surface temperature",
    description: "Regional land-surface heat pattern",
    resolution: "1 km",
    limitation: "A 1 km pixel covers 100 hectares. It is a regional heat-context layer, not crop-leaf temperature or farm soil temperature.",
    format: "image/png",
  },
] as const;

export type NasaGibsLayer = (typeof NASA_GIBS_LAYERS)[number]["id"];

/**
 * GIBS near-real-time layers can lag the current UTC date while scenes are
 * acquired, processed and published. Avoid requesting the newest five days
 * for optical browse layers; older dates explicitly selected by the user are
 * preserved unchanged.
 */
export const NASA_GIBS_RECENT_DATA_LAG_DAYS = 5;

export function getNasaGibsRequestDate(
  requestedDate: string,
  now: Date = new Date(),
): string {
  const safeLatest = new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()),
  );
  safeLatest.setUTCDate(safeLatest.getUTCDate() - NASA_GIBS_RECENT_DATA_LAG_DAYS);
  const safeLatestDate = safeLatest.toISOString().slice(0, 10);
  return requestedDate > safeLatestDate ? safeLatestDate : requestedDate;
}


const LAYER_BY_ID: Map<string, (typeof NASA_GIBS_LAYERS)[number]> = new Map(
  NASA_GIBS_LAYERS.map((layer) => [layer.id, layer] as const),
);

export function isNasaGibsLayer(value: unknown): value is NasaGibsLayer {
  return typeof value === "string" && LAYER_BY_ID.has(value);
}

export function getNasaGibsLayer(value: NasaGibsLayer) {
  return LAYER_BY_ID.get(value)!;
}

function getBounds(geometry: SatelliteGeometry) {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const positions = polygons.flat(2);
  const longitudes = positions.map((position) => position[0]);
  const latitudes = positions.map((position) => position[1]);
  const rawMinLongitude = Math.min(...longitudes);
  const rawMaxLongitude = Math.max(...longitudes);
  const rawMinLatitude = Math.min(...latitudes);
  const rawMaxLatitude = Math.max(...latitudes);
  // GIBS browse layers are coarse. Include a small surrounding region so a
  // small farm is not rendered as one stretched pixel with no local context.
  const centerLongitude = (rawMinLongitude + rawMaxLongitude) / 2;
  const centerLatitude = (rawMinLatitude + rawMaxLatitude) / 2;
  const longitudeSpan = Math.max(rawMaxLongitude - rawMinLongitude, 0.06);
  const latitudeSpan = Math.max(rawMaxLatitude - rawMinLatitude, 0.06);
  return {
    minLongitude: centerLongitude - longitudeSpan / 2,
    minLatitude: centerLatitude - latitudeSpan / 2,
    maxLongitude: centerLongitude + longitudeSpan / 2,
    maxLatitude: centerLatitude + latitudeSpan / 2,
  };
}

function getImageDimensions(geometry: SatelliteGeometry) {
  const bounds = getBounds(geometry);
  const meanLatitude = (bounds.minLatitude + bounds.maxLatitude) / 2;
  const longitudeSpan =
    (bounds.maxLongitude - bounds.minLongitude) *
    Math.cos((meanLatitude * Math.PI) / 180);
  const latitudeSpan = bounds.maxLatitude - bounds.minLatitude;
  const ratio = Math.max(0.25, Math.min(4, longitudeSpan / Math.max(latitudeSpan, 0.00001)));
  return ratio >= 1
    ? { width: 640, height: Math.max(160, Math.round(640 / ratio)) }
    : { width: Math.max(160, Math.round(640 * ratio)), height: 640 };
}

/**
 * Request a date-specific NASA GIBS WMS image for the saved farm boundary.
 * GIBS is a public visualization service and does not require an API key.
 */
export async function requestNasaGibsImage(
  geometry: SatelliteGeometry,
  layer: NasaGibsLayer,
  date: string,
): Promise<Response> {
  const definition = getNasaGibsLayer(layer);
  const effectiveDate = getNasaGibsRequestDate(date);
  const bounds = getBounds(geometry);
  const { width, height } = getImageDimensions(geometry);
  const query = new URLSearchParams({
    SERVICE: "WMS",
    REQUEST: "GetMap",
    VERSION: "1.1.1",
    LAYERS: definition.layerId,
    STYLES: "",
    SRS: "EPSG:4326",
    BBOX: [
      bounds.minLongitude,
      bounds.minLatitude,
      bounds.maxLongitude,
      bounds.maxLatitude,
    ].join(","),
    WIDTH: String(width),
    HEIGHT: String(height),
    FORMAT: definition.format,
    TRANSPARENT: "FALSE",
    TIME: effectiveDate,
  });

  return fetch(
    "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?" + query.toString(),
    {
      headers: { Accept: definition.format },
      signal: AbortSignal.timeout(45_000),
    },
  );
}
