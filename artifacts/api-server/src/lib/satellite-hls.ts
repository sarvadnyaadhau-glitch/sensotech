import type { SatelliteGeometry } from "./satellite-geometry.ts";
import { requestNasaGibsImageForDate, type NasaGibsLayer } from "./satellite-nasa.ts";

/**
 * NASA HLS v2.0 observation discovery.
 *
 * CMR-STAC identifies real, farm-intersecting L30/S30 granules. The actual
 * displayed image is then rendered by NASA GIBS for the saved farm-area bbox
 * at that granule's acquisition date. This avoids stretching a full-tile
 * browse thumbnail and keeps the image aligned to the selected farm context.
 */
export const NASA_HLS_LAYERS = [
  {
    id: "landsat-8-9-hls-l30",
    collection: "HLSL30_2.0",
    gibsLayer: "landsat-8-9-hls-l30",
    label: "NASA HLS L30 · Landsat 8/9",
    resolution: "30 m",
    meaning: "Harmonized Landsat 8/9 surface-reflectance observation on the common HLS 30 m grid.",
    limitation: "This is a farm-area NASA GIBS browse rendering at the matching granule date, not a calibrated reflectance raster or farm-polygon pixel analysis. A 30 m pixel covers 900 m²; small fields contain few pixels.",
  },
  {
    id: "hls-s30",
    collection: "HLSS30_2.0",
    gibsLayer: "hls-s30",
    label: "NASA HLS S30 · Sentinel-2",
    resolution: "30 m",
    meaning: "Harmonized Sentinel-2 surface-reflectance observation resampled to the common HLS 30 m grid for cross-sensor time-series comparison.",
    limitation: "HLS S30 is 30 m, not native Sentinel-2 10 m. This is a farm-area NASA GIBS browse rendering, not calibrated reflectance or farm-polygon pixel analysis.",
  },
] as const;

export type NasaHlsLayer = (typeof NASA_HLS_LAYERS)[number]["id"];

export interface NasaHlsScene {
  id: string;
  collection: string;
  product: NasaHlsLayer;
  acquiredAt: string;
  cloudCover: number | null;
}

interface CmrStacItem {
  id?: unknown;
  collection?: unknown;
  properties?: Record<string, unknown>;
}

const CMR_STAC_SEARCH_URL = "https://cmr.earthdata.nasa.gov/stac/LPCLOUD/search";
const SEARCH_TIMEOUT_MS = 30_000;
const LAYER_BY_ID = new Map<string, (typeof NASA_HLS_LAYERS)[number]>(
  NASA_HLS_LAYERS.map((layer) => [layer.id, layer] as const),
);

export function isNasaHlsLayer(value: unknown): value is NasaHlsLayer {
  return typeof value === "string" && LAYER_BY_ID.has(value);
}

export function getNasaHlsLayer(value: NasaHlsLayer) {
  return LAYER_BY_ID.get(value)!;
}

export function normalizeNasaHlsScene(value: unknown): NasaHlsScene | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as CmrStacItem;
  const id = typeof item.id === "string" ? item.id : "";
  const collection = typeof item.collection === "string" ? item.collection : "";
  const layer = NASA_HLS_LAYERS.find((candidate) => candidate.collection === collection);
  const properties = item.properties ?? {};
  const rawDate =
    properties.datetime ??
    properties.start_datetime ??
    properties.acquisition_datetime;
  if (!id || !layer || typeof rawDate !== "string" || !Number.isFinite(Date.parse(rawDate))) {
    return null;
  }
  const rawCloud = properties["eo:cloud_cover"] ?? properties.cloud_cover;
  const cloudCover =
    typeof rawCloud === "number" && Number.isFinite(rawCloud)
      ? Math.max(0, Math.min(100, rawCloud))
      : null;
  return {
    id,
    collection,
    product: layer.id,
    acquiredAt: new Date(rawDate).toISOString(),
    cloudCover,
  };
}

export async function requestNasaHlsPreview(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
  layerId: string,
): Promise<{ response: Response; scene: NasaHlsScene }> {
  if (!isNasaHlsLayer(layerId)) throw new Error("NASA_HLS_UNSUPPORTED_LAYER");
  const layer = getNasaHlsLayer(layerId);
  const response = await fetch(CMR_STAC_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/geo+json, application/json",
    },
    body: JSON.stringify({
      collections: [layer.collection],
      datetime: from + "T00:00:00Z/" + to + "T23:59:59Z",
      intersects: geometry,
      limit: 100,
    }),
    signal: AbortSignal.timeout(SEARCH_TIMEOUT_MS),
  });

  if (response.status === 429) throw new Error("NASA_HLS_RATE_LIMIT");
  const payload = await response.json().catch(() => null) as { features?: unknown[] } | null;
  if (!response.ok || !payload || !Array.isArray(payload.features)) {
    throw new Error("NASA_HLS_SEARCH_FAILED_" + response.status);
  }

  const scenes = payload.features
    .map(normalizeNasaHlsScene)
    .filter((scene): scene is NasaHlsScene => scene !== null)
    .filter((scene) => scene.product === layerId)
    .sort((a, b) => Date.parse(b.acquiredAt) - Date.parse(a.acquiredAt));

  if (!scenes.length) throw new Error("NASA_HLS_NO_SCENE");

  // CMR can return several acquisitions for the farm boundary. Try newest
  // first; if GIBS has no local pixels for one date, continue to the next.
  for (const scene of scenes.slice(0, 12)) {
    try {
      const image = await requestNasaGibsImageForDate(
        geometry,
        layer.gibsLayer as NasaGibsLayer,
        scene.acquiredAt.slice(0, 10),
      );
      return { response: image, scene };
    } catch (error) {
      if (error instanceof Error && error.message === "NASA_GIBS_RATE_LIMIT") {
        throw new Error("NASA_HLS_RATE_LIMIT");
      }
      if (error instanceof Error && error.message === "NASA_GIBS_NO_LOCAL_IMAGE") continue;
      throw error;
    }
  }
  throw new Error("NASA_HLS_NO_LOCAL_IMAGE");
}
