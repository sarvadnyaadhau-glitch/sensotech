import type { SatelliteGeometry } from "./satellite-geometry";

/**
 * NASA Harmonized Landsat-Sentinel (HLS) v2.0 browse previews.
 *
 * CMR-STAC is used for granule discovery. We deliberately consume only the
 * provider's browse JPEG/PNG here; numerical analysis of HLS COG bands and
 * Fmask/QA is a separate workflow and must not be inferred from a browse image.
 */
export const NASA_HLS_LAYERS = [
  {
    id: "hls-l30",
    collection: "HLSL30.v2.0",
    label: "NASA HLS L30 · Landsat 8/9",
    resolution: "30 m",
    meaning: "Harmonized Landsat 8/9 surface-reflectance observation, aligned to the HLS 30 m grid.",
    limitation: "The browse asset is a tile-level visual preview, not a farm-clipped reflectance raster or calibrated pixel analysis. A 30 m pixel covers 900 m²; small fields contain few pixels. Use acquisition date, cloud metadata and field checks.",
  },
  {
    id: "hls-s30",
    collection: "HLSS30.v2.0",
    label: "NASA HLS S30 · Sentinel-2",
    resolution: "30 m",
    meaning: "Harmonized Sentinel-2 surface-reflectance observation, resampled to the common HLS 30 m grid for cross-sensor time-series analysis.",
    limitation: "HLS S30 is 30 m, not native Sentinel-2 10 m. The browse asset is not a farm-clipped reflectance raster or calibrated pixel analysis. A 30 m pixel covers 900 m²; small fields contain few pixels.",
  },
] as const;

export type NasaHlsLayer = (typeof NASA_HLS_LAYERS)[number]["id"];

export interface NasaHlsScene {
  id: string;
  collection: string;
  product: NasaHlsLayer;
  acquiredAt: string;
  cloudCover: number | null;
  previewUrl: string;
  bounds: [number, number, number, number] | null;
}

interface StacAsset {
  href?: unknown;
  type?: unknown;
  roles?: unknown;
  title?: unknown;
}

interface StacItem {
  id?: unknown;
  collection?: unknown;
  bbox?: unknown;
  properties?: Record<string, unknown>;
  assets?: Record<string, unknown>;
}

const CMR_STAC_SEARCH_URL = "https://cmr.earthdata.nasa.gov/stac/LPCLOUD/search";
const ALLOWED_BROWSE_HOSTS = new Set(["lpdaac.earthdata.nasa.gov"]);
const MAX_PREVIEW_BYTES = 8 * 1024 * 1024;
const SEARCH_TIMEOUT_MS = 30_000;
const PREVIEW_TIMEOUT_MS = 35_000;

const LAYER_BY_ID = new Map<string, (typeof NASA_HLS_LAYERS)[number]>(
  NASA_HLS_LAYERS.map((layer) => [layer.id, layer] as const),
);

export function isNasaHlsLayer(value: unknown): value is NasaHlsLayer {
  return typeof value === "string" && LAYER_BY_ID.has(value);
}

export function getNasaHlsLayer(value: NasaHlsLayer) {
  return LAYER_BY_ID.get(value)!;
}

export function isAllowedNasaHlsBrowseUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ALLOWED_BROWSE_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function parseBounds(value: unknown): [number, number, number, number] | null {
  if (
    !Array.isArray(value) ||
    value.length < 4 ||
    !value.slice(0, 4).every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate))
  ) return null;
  const [west, south, east, north] = value.slice(0, 4) as number[];
  if (west < -180 || west > 180 || east < -180 || east > 180 ||
      south < -90 || south > 90 || north < -90 || north > 90 ||
      east <= west || north <= south) return null;
  return [west, south, east, north];
}

function getBrowseUrl(assets: Record<string, unknown> | undefined): string | null {
  if (!assets) return null;
  const candidates = Object.entries(assets).flatMap(([key, value]) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return [];
    const asset = value as StacAsset;
    const href = asset.href;
    if (!isAllowedNasaHlsBrowseUrl(href)) return [];
    const type = typeof asset.type === "string" ? asset.type.toLowerCase() : "";
    const roles = Array.isArray(asset.roles) ? asset.roles.map((role) => String(role).toLowerCase()) : [];
    const isBrowse = key.toLowerCase() === "browse" ||
      roles.some((role) => ["browse", "thumbnail", "overview", "visual"].includes(role));
    const isImage = type.includes("image/jpeg") || type.includes("image/png") ||
      /\.(?:jpe?g|png)(?:$|\?)/i.test(href);
    return isBrowse && isImage ? [{ href, rank: key.toLowerCase() === "browse" ? 0 : 1 }] : [];
  });
  candidates.sort((a, b) => a.rank - b.rank);
  return candidates[0]?.href ?? null;
}

export function normalizeNasaHlsScene(value: unknown): NasaHlsScene | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as StacItem;
  const id = typeof item.id === "string" ? item.id : "";
  const collection = typeof item.collection === "string" ? item.collection : "";
  const layer = NASA_HLS_LAYERS.find((candidate) => candidate.collection === collection);
  const properties = item.properties ?? {};
  const rawDate = properties.datetime ?? properties.start_datetime ?? properties.acquisition_datetime;
  if (!id || !layer || typeof rawDate !== "string" || !Number.isFinite(Date.parse(rawDate))) return null;
  const previewUrl = getBrowseUrl(item.assets);
  if (!previewUrl) return null;
  const rawCloud = properties["eo:cloud_cover"] ?? properties.cloud_cover;
  const cloudCover = typeof rawCloud === "number" && Number.isFinite(rawCloud)
    ? Math.max(0, Math.min(100, rawCloud))
    : null;
  return {
    id,
    collection,
    product: layer.id,
    acquiredAt: new Date(rawDate).toISOString(),
    cloudCover,
    previewUrl,
    bounds: parseBounds(item.bbox),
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
  const searchResponse = await fetch(CMR_STAC_SEARCH_URL, {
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
  if (searchResponse.status === 429) throw new Error("NASA_HLS_RATE_LIMIT");
  const payload = await searchResponse.json().catch(() => null) as { features?: unknown[] } | null;
  if (!searchResponse.ok || !payload || !Array.isArray(payload.features)) {
    throw new Error("NASA_HLS_SEARCH_FAILED_" + searchResponse.status);
  }

  const scenes = payload.features
    .map(normalizeNasaHlsScene)
    .filter((scene): scene is NasaHlsScene => scene !== null)
    .filter((scene) => scene.product === layerId)
    .sort((a, b) => Date.parse(b.acquiredAt) - Date.parse(a.acquiredAt));

  if (!scenes.length) throw new Error("NASA_HLS_NO_SCENE");

  // Prefer the newest usable observation. If its browse asset is unavailable,
  // try the next provider scene rather than returning a broken/blank preview.
  for (const scene of scenes.slice(0, 8)) {
    const previewResponse = await fetch(scene.previewUrl, {
      headers: { Accept: "image/jpeg,image/png" },
      redirect: "follow",
      signal: AbortSignal.timeout(PREVIEW_TIMEOUT_MS),
    });
    let finalHost = "";
    try { finalHost = new URL(previewResponse.url || scene.previewUrl).hostname; } catch { /* rejected below */ }
    if (!previewResponse.ok || !ALLOWED_BROWSE_HOSTS.has(finalHost)) {
      await previewResponse.body?.cancel().catch(() => undefined);
      continue;
    }
    const contentType = (previewResponse.headers.get("content-type") || "").toLowerCase();
    if (!contentType.includes("image/jpeg") && !contentType.includes("image/png")) {
      await previewResponse.body?.cancel().catch(() => undefined);
      continue;
    }
    const bytes = Buffer.from(await previewResponse.arrayBuffer());
    if (!bytes.length || bytes.length > MAX_PREVIEW_BYTES) continue;
    return {
      response: new Response(bytes, { status: 200, headers: { "Content-Type": contentType.includes("image/png") ? "image/png" : "image/jpeg" } }),
      scene,
    };
  }
  throw new Error("NASA_HLS_NO_PREVIEW");
}
