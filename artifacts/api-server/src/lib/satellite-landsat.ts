import type { SatelliteGeometry } from "./satellite-geometry";

export type LandsatProduct = "surface-reflectance" | "surface-temperature";

export interface LandsatScene {
  id: string;
  platform: "LANDSAT_8" | "LANDSAT_9";
  acquiredAt: string;
  cloudCover: number | null;
  collection: string;
  browseUrl: string;
}

const STAC_SEARCH_URL = "https://landsatlook.usgs.gov/stac-server/search";
const COLLECTION_BY_PRODUCT: Record<LandsatProduct, string> = {
  "surface-reflectance": "landsat-c2l2-sr",
  "surface-temperature": "landsat-c2l2-st",
};
const ALLOWED_BROWSE_HOSTS = new Set([
  "landsatlook.usgs.gov",
  "earthexplorer.usgs.gov",
  "usgs-landsat.s3.us-west-2.amazonaws.com",
  "s3.us-west-2.amazonaws.com",
]);

export function isLandsatProduct(value: unknown): value is LandsatProduct {
  return value === "surface-reflectance" || value === "surface-temperature";
}

function safeBrowseUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || !ALLOWED_BROWSE_HOSTS.has(url.hostname)) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

export function normalizeLandsatScene(value: unknown): LandsatScene | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, any>;
  const properties =
    item.properties && typeof item.properties === "object" ? item.properties : {};
  const platform = String(properties.platform ?? "")
    .replace(/-/g, "_")
    .toUpperCase();
  if (platform !== "LANDSAT_8" && platform !== "LANDSAT_9") return null;

  const acquiredAt =
    typeof properties.datetime === "string"
      ? properties.datetime
      : typeof properties["landsat:scene_start_time"] === "string"
        ? properties["landsat:scene_start_time"]
        : "";
  if (!acquiredAt || !Number.isFinite(Date.parse(acquiredAt))) return null;

  const assets =
    item.assets && typeof item.assets === "object" ? item.assets : {};
  const browseUrl =
    safeBrowseUrl(assets.reduced_resolution_browse?.href) ??
    safeBrowseUrl(assets.thumbnail?.href);
  if (!browseUrl) return null;

  const rawCloud = properties["eo:cloud_cover"];
  const cloudCover =
    typeof rawCloud === "number" && Number.isFinite(rawCloud)
      ? Math.max(0, Math.min(100, rawCloud))
      : null;
  const id = typeof item.id === "string" ? item.id : "";
  if (!id) return null;

  return {
    id,
    platform,
    acquiredAt,
    cloudCover,
    collection:
      typeof item.collection === "string" ? item.collection : "landsat-c2l2-sr",
    browseUrl,
  };
}

export async function searchLandsatScenes(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
  product: LandsatProduct,
): Promise<LandsatScene[]> {
  if (!isLandsatProduct(product)) {
    throw new Error("LANDSAT_UNSUPPORTED_PRODUCT");
  }
  const response = await fetch(STAC_SEARCH_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Accept: "application/geo+json, application/json",
    },
    body: JSON.stringify({
      collections: [COLLECTION_BY_PRODUCT[product]],
      intersects: geometry,
      datetime: from + "T00:00:00Z/" + to + "T23:59:59Z",
      limit: 100,
      query: { "eo:cloud_cover": { lte: 100 } },
    }),
    signal: AbortSignal.timeout(35_000),
  });

  if (!response.ok) {
    const detail = await response.text().catch(() => "");
    throw new Error(
      "LANDSAT_STAC_HTTP_" + response.status + ":" + detail.slice(0, 250),
    );
  }

  const payload = (await response.json().catch(() => null)) as
    | { features?: unknown[] }
    | null;
  if (!payload || !Array.isArray(payload.features)) {
    throw new Error("LANDSAT_STAC_INVALID_RESPONSE");
  }

  return payload.features
    .map(normalizeLandsatScene)
    .filter((scene): scene is LandsatScene => scene !== null)
    .sort((a, b) => {
      const cloudA = a.cloudCover ?? 100;
      const cloudB = b.cloudCover ?? 100;
      if (cloudA !== cloudB) return cloudA - cloudB;
      return Date.parse(b.acquiredAt) - Date.parse(a.acquiredAt);
    })
    .slice(0, 30);
}

export async function requestLandsatBrowseImage(
  scene: LandsatScene,
): Promise<Response> {
  const response = await fetch(scene.browseUrl, {
    headers: { Accept: "image/jpeg,image/png" },
    signal: AbortSignal.timeout(45_000),
  });
  return response;
}
