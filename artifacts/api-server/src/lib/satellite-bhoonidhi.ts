import type { SatelliteGeometry } from "./satellite-geometry.ts";

export const BHOONIDHI_COLLECTIONS = [
  {
    id: "nisar-gslc",
    collection: "NISAR_SSAR-Beta_GSLC",
    collectionCandidates: ["NISAR_SSAR_GSLC","NISAR_SSAR-Beta_GSLC"],
    satellite: "NISAR",
    label: "NISAR · GSLC radar",
    resolution: "Product-defined; inspect item metadata",
    meaning: "NISAR ISRO S-band SAR product for geocoded radar and vegetation/surface-structure change research; it complements, but is not the NASA L-band stream.",
    limitation: "Bhoonidhi only contributes an image when the STAC item includes a usable browse/thumbnail asset. Radar response is affected by crop structure, surface roughness, geometry and moisture; it is not a direct pest diagnosis or root-zone moisture measurement.",
  },
  {
    id: "nisar-rslc",
    collection: "NISAR_SSAR-Beta_RSLC",
    collectionCandidates: ["NISAR_SSAR_RSLC","NISAR_SSAR-Beta_RSLC"],
    satellite: "NISAR",
    label: "NISAR · RSLC radar",
    resolution: "Product-defined; inspect item metadata",
    meaning: "NISAR ISRO S-band radar single-look complex source product for advanced radar-processing research.",
    limitation: "Single-look complex data require specialized SAR processing and are not directly interpretable as a crop image. Attach only a provider-hosted browse preview; never infer pest presence, crop stress or water content directly from raw complex data.",
  },
  {
    id: "nisar-gcov",
    collection: "NISAR_SSAR-Beta_GCOV",
    collectionCandidates: ["NISAR_SSAR_GCOV","NISAR_SSAR-Beta_GCOV"],
    satellite: "NISAR",
    label: "NISAR · GCOV radar",
    resolution: "Product-defined; inspect item metadata",
    meaning: "NISAR ISRO S-band geocoded covariance radar product for multi-polarization surface and vegetation-structure change research.",
    limitation: "Bhoonidhi only contributes an image when the STAC item includes a usable browse/thumbnail asset. Radar response is affected by crop structure, surface roughness, geometry and moisture; it is not a direct pest diagnosis or root-zone moisture measurement.",
  },
  {
    id: "resourcesat-liss4",
    collection: "ResourceSat-2A_LISS4-MX70_L2",
    collectionCandidates: ["ResourceSat-2A_LISS4-MX70_L2","ResourceSat-2_LISS4-MX70_L2"],
    satellite: "Resourcesat-2A",
    label: "Resourcesat-2A · LISS-4",
    resolution: "5.8 m nominal",
    meaning: "Higher-detail multispectral optical observations for crop-cover patterns and within-field anomaly scouting.",
    limitation: "A browse preview is not a calibrated crop diagnosis. Cloud, haze, acquisition gaps, mixed pixels and crop stage affect interpretation; use only actual observation dates and field verification.",
  },
  {
    id: "resourcesat-liss3",
    collection: "ResourceSat-2A_LISS3_BOA",
    collectionCandidates: ["ResourceSat-2A_LISS3_BOA","ResourceSat-2_LISS3_BOA"],
    satellite: "Resourcesat-2A",
    label: "Resourcesat-2A · LISS-3 BOA",
    resolution: "23.5 m nominal",
    meaning: "Surface-reflectance product for broader crop and vegetation-condition comparisons.",
    limitation: "A browse preview is not a calibrated crop diagnosis. Cloud, haze, acquisition gaps, mixed pixels and crop stage affect interpretation; use only actual observation dates and field verification.",
  },
  {
    id: "resourcesat-awifs",
    collection: "ResourceSat-2A_AWIFS_BOA",
    collectionCandidates: ["ResourceSat-2A_AWIFS_BOA","ResourceSat-2_AWIFS_BOA"],
    satellite: "Resourcesat-2A",
    label: "Resourcesat-2A · AWiFS BOA",
    resolution: "56 m nominal",
    meaning: "Wide-area surface-reflectance observations for district and regional crop-condition context.",
    limitation: "AWiFS is too coarse for most small-field hotspot mapping. Use for regional context and time-series trends, not individual plants or plot-level prescriptions.",
  },
  {
    id: "nisar-l4-soil-moisture",
    collection: "NISAR_SSAR_SoilMoisture",
    collectionCandidates: ["NISAR_SSAR_SoilMoisture", "NISAR_SSAR-Beta_SoilMoisture"],
    satellite: "NISAR",
    label: "NISAR L4 · Volumetric soil moisture",
    resolution: "100 m output spacing",
    meaning: "ISRO NISAR L4 Active-Passive volumetric surface soil-moisture product. It combines NISAR S-band SAR and SMAP L-band brightness-temperature inputs; use the actual acquisition date and RQF quality layer with the moisture raster.",
    limitation: "Beta v1.0.0 is provisional. It represents surface moisture context, not root-zone moisture, crop stress diagnosis, pest identity, NPK, pH or EC. Numerical use requires the GeoTIFF and RQF pair: RQF 0 is the primary quantitative class, RQF 1/2 are texture-limit constrained, RQF 3/4 are qualitative caution and RQF 5/fill values must be excluded. A JPEG browse preview is not a numeric measurement.",
  },
  {
    id: "eos04-surface-soil-moisture",
    collection: "EOS-04_SAR-MRS_SM",
    collectionCandidates: ["EOS-04_SAR-MRS_SM"],
    satellite: "EOS-04 (RISAT-1A)",
    label: "EOS-04 · Surface soil moisture",
    resolution: "500 m · 17-day repeat/composite",
    meaning: "ISRO operational C-band SAR + SMAP-derived surface-soil-moisture product for regional crop-water and drought context.",
    limitation: "A 500 m pixel covers about 25 hectares and the product is repeated/composited on a 17-day cycle. It cannot identify water-stressed rows or individual plants in a small farm; use as regional context alongside Sentinel-2, Sentinel-1, weather and field checks. This measures surface moisture context, not NPK, pH, EC or root-zone water.",
  },
] as const;

export type BhoonidhiCollectionId = (typeof BHOONIDHI_COLLECTIONS)[number]["id"];

export interface BhoonidhiScene {
  id: string;
  collection: string;
  acquiredAt: string;
  cloudCover: number | null;
  previewUrl: string | null;
  bounds: [number, number, number, number] | null;
  label: string;
}

interface BhoonidhiStacItem {
  id?: unknown;
  collection?: unknown;
  bbox?: unknown;
  properties?: Record<string, unknown>;
  assets?: Record<string, unknown>;
}

interface BhoonidhiSearchCache {
  key: string;
  expiresAt: number;
  items: BhoonidhiStacItem[];
}

let cachedToken: { accessToken: string; refreshToken: string; expiresAt: number } | null = null;
let tokenRequest: Promise<string> | null = null;
let searchCache: BhoonidhiSearchCache | null = null;
let searchRequest: { key: string; promise: Promise<BhoonidhiStacItem[]> } | null = null;
let collectionIdsCache: { ids: string[]; expiresAt: number } | null = null;
let collectionIdsRequest: Promise<string[]> | null = null;
const COLLECTIONS_CACHE_MS = 15 * 60 * 1000;

const BHOONIDHI_API = "https://bhoonidhi-api.nrsc.gov.in";
const TOKEN_URL = BHOONIDHI_API + "/auth/token";
const SEARCH_URL = BHOONIDHI_API + "/data/search";
const SEARCH_CACHE_MS = 5 * 60 * 1000;
const ALLOWED_PREVIEW_HOSTS = new Set([
  "bhoonidhi-api.nrsc.gov.in",
  "bhoonidhi.nrsc.gov.in",
]);

export function isBhoonidhiConfigured(): boolean {
  return Boolean(process.env.BHOONIDHI_USER_ID && process.env.BHOONIDHI_PASSWORD);
}

export function isBhoonidhiCollectionId(value: unknown): value is BhoonidhiCollectionId {
  return BHOONIDHI_COLLECTIONS.some((item) => item.id === value);
}

export function isAllowedBhoonidhiPreviewUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    const url = new URL(value);
    return url.protocol === "https:" && ALLOWED_PREVIEW_HOSTS.has(url.hostname);
  } catch {
    return false;
  }
}

function getCollection(value: string) {
  return BHOONIDHI_COLLECTIONS.find((item) => item.id === value || item.collection === value || (item.collectionCandidates as readonly string[]).includes(value)) ?? null;
}

function parseSceneDate(item: BhoonidhiStacItem): string {
  const properties = item.properties ?? {};
  const value =
    properties.datetime ??
    properties.start_datetime ??
    properties["landsat:scene_start_time"] ??
    properties.acquisition_datetime;
  if (typeof value !== "string" || !Number.isFinite(Date.parse(value))) return "";
  return new Date(value).toISOString();
}

function getPreviewUrl(item: BhoonidhiStacItem): string | null {
  const assets = item.assets ?? {};
  const candidates = Object.entries(assets).map(([key, value]) => {
    if (!value || typeof value !== "object" || Array.isArray(value)) return null;
    const asset = value as Record<string, unknown>;
    const href = asset.href;
    if (!isAllowedBhoonidhiPreviewUrl(href)) return null;
    const roles = Array.isArray(asset.roles) ? asset.roles.map((role) => String(role).toLowerCase()) : [];
    const mediaType = typeof asset.type === "string" ? asset.type.toLowerCase() : "";
    const keyName = key.toLowerCase();
    const looksLikePreview =
      roles.some((role) => ["thumbnail", "overview", "browse", "visual"].includes(role.toLowerCase())) ||
      /(thumb|browse|preview|quicklook|overview|visual)/.test(keyName) ||
      mediaType.startsWith("image/");
    if (!looksLikePreview || !(mediaType.includes("image/png") || mediaType.includes("image/jpeg"))) return null;
    const rank =
      roles.includes("thumbnail") ? 0 :
      roles.includes("overview") ? 1 :
      roles.includes("browse") ? 2 :
      roles.includes("visual") ? 3 : 4;
    return { href, rank };
  }).filter((item): item is { href: string; rank: number } => item !== null);

  candidates.sort((a, b) => a.rank - b.rank);
  return candidates[0]?.href ?? null;
}

export function normalizeBhoonidhiScene(value: unknown): BhoonidhiScene | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as BhoonidhiStacItem;
  const id = typeof item.id === "string" ? item.id : "";
  const collection = typeof item.collection === "string" ? item.collection : "";
  const acquiredAt = parseSceneDate(item);
  if (!id || !collection || !acquiredAt) return null;
  const rawCloud = item.properties?.["eo:cloud_cover"];
  const cloudCover =
    typeof rawCloud === "number" && Number.isFinite(rawCloud)
      ? Math.max(0, Math.min(100, rawCloud))
      : null;
  const previewUrl = getPreviewUrl(item);
  const metadata = BHOONIDHI_COLLECTIONS.find((entry) => (entry.collectionCandidates as readonly string[]).includes(collection));
  const rawBounds = item.bbox;
  const bounds: [number, number, number, number] | null =
    Array.isArray(rawBounds) &&
    rawBounds.length >= 4 &&
    rawBounds.slice(0, 4).every((coordinate) => typeof coordinate === "number" && Number.isFinite(coordinate)) &&
    Number(rawBounds[0]) >= -180 &&
    Number(rawBounds[0]) <= 180 &&
    Number(rawBounds[2]) >= -180 &&
    Number(rawBounds[2]) <= 180 &&
    Number(rawBounds[1]) >= -90 &&
    Number(rawBounds[1]) <= 90 &&
    Number(rawBounds[3]) >= -90 &&
    Number(rawBounds[3]) <= 90 &&
    Number(rawBounds[2]) > Number(rawBounds[0]) &&
    Number(rawBounds[3]) > Number(rawBounds[1])
      ? [Number(rawBounds[0]), Number(rawBounds[1]), Number(rawBounds[2]), Number(rawBounds[3])]
      : null;
  return {
    id,
    collection,
    acquiredAt,
    cloudCover,
    previewUrl,
    bounds,
    label: metadata?.label ?? collection,
  };
}

async function requestToken(refresh = false): Promise<string> {
  const userId = process.env.BHOONIDHI_USER_ID;
  const password = process.env.BHOONIDHI_PASSWORD;
  if (!userId || !password) throw new Error("BHOONIDHI_NOT_CONFIGURED");

  const body = refresh && cachedToken?.refreshToken
    ? { userId, refresh_token: cachedToken.refreshToken, grant_type: "refresh_token" }
    : { userId, password, grant_type: "password" };

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(20_000),
  });
  const payload = (await response.json().catch(() => null)) as
    | { access_token?: string; refresh_token?: string; expires_in?: number }
    | null;
  if (!response.ok || !payload?.access_token) {
    if (refresh) {
      cachedToken = null;
      return requestToken(false);
    }
    throw new Error("BHOONIDHI_AUTH_FAILED_" + response.status);
  }
  const expiresIn = Number.isFinite(payload.expires_in) ? Number(payload.expires_in) : 1200;
  cachedToken = {
    accessToken: payload.access_token,
    refreshToken: payload.refresh_token ?? cachedToken?.refreshToken ?? "",
    expiresAt: Date.now() + Math.max(60, expiresIn - 60) * 1000,
  };
  return cachedToken.accessToken;
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  if (!forceRefresh && cachedToken && Date.now() < cachedToken.expiresAt) {
    return cachedToken.accessToken;
  }
  if (tokenRequest) return tokenRequest;
  tokenRequest = requestToken(forceRefresh);
  try {
    return await tokenRequest;
  } finally {
    tokenRequest = null;
  }
}

export function resolveAvailableBhoonidhiCollectionId(collectionId: string, availableCollectionIds: string[]): string | null {
  const definition = getCollection(collectionId);
  if (!definition) return null;
  return (definition.collectionCandidates as readonly string[]).find((candidate) => availableCollectionIds.includes(candidate)) ?? null;
}

async function getAvailableBhoonidhiCollectionIds(): Promise<string[]> {
  if (collectionIdsCache && Date.now() < collectionIdsCache.expiresAt) return collectionIdsCache.ids;
  if (collectionIdsRequest) return collectionIdsRequest;

  collectionIdsRequest = (async () => {
    const token = await getAccessToken();
    const response = await fetch(BHOONIDHI_API + "/data/collections", {
      headers: { Authorization: "Bearer " + token, Accept: "application/json" },
      signal: AbortSignal.timeout(25_000),
    });
    const payload = await response.json().catch(() => null) as
      | { collections?: unknown[]; features?: unknown[] }
      | unknown[]
      | null;
    if (!response.ok || !payload) throw new Error("BHOONIDHI_COLLECTIONS_FAILED_" + response.status);
    const records = Array.isArray(payload)
      ? payload
      : Array.isArray(payload.collections)
        ? payload.collections
        : Array.isArray(payload.features)
          ? payload.features
          : [];
    const ids = records.map((record) => {
      if (typeof record === "string") return record;
      if (!record || typeof record !== "object" || Array.isArray(record)) return "";
      const id = (record as Record<string, unknown>).id;
      return typeof id === "string" ? id : "";
    }).filter(Boolean);
    if (!ids.length) throw new Error("BHOONIDHI_COLLECTIONS_EMPTY");
    collectionIdsCache = { ids, expiresAt: Date.now() + COLLECTIONS_CACHE_MS };
    return ids;
  })();
  try { return await collectionIdsRequest; }
  finally { collectionIdsRequest = null; }
}

async function searchBhoonidhiItems(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
): Promise<BhoonidhiStacItem[]> {
  const availableIds = await getAvailableBhoonidhiCollectionIds();
  const collectionIds = [...new Set(BHOONIDHI_COLLECTIONS.flatMap((item) => item.collectionCandidates).filter((id) => availableIds.includes(id)))];
  if (!collectionIds.length) throw new Error("BHOONIDHI_NO_SUPPORTED_COLLECTIONS");
  const key = JSON.stringify({ geometry, from, to, collectionIds });
  if (searchCache?.key === key && Date.now() < searchCache.expiresAt) return searchCache.items;
  if (searchRequest?.key === key) return searchRequest.promise;

  const promise = (async () => {
    const body = {
      collections: collectionIds,
      datetime: from + "T00:00:00Z/" + to + "T23:59:59Z",
      intersects: geometry,
      filter: { args: [{ property: "Online" }, "Y"], op: "eq" },
      "filter-lang": "cql2-json",
      limit: 100,
      sortby: [{ field: "datetime", direction: "desc" }],
    };
    const send = async (token: string) => fetch(SEARCH_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Accept: "application/geo+json, application/json",
      },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(35_000),
    });
    let response = await send(await getAccessToken());
    if (response.status === 401) response = await send(await getAccessToken(true));
    const payload = (await response.json().catch(() => null)) as
      | { features?: unknown[] }
      | null;
    if (!response.ok || !payload || !Array.isArray(payload.features)) {
      throw new Error("BHOONIDHI_SEARCH_FAILED_" + response.status);
    }
    const items = payload.features.filter(
      (item): item is BhoonidhiStacItem => !!item && typeof item === "object" && !Array.isArray(item),
    );
    searchCache = { key, items, expiresAt: Date.now() + SEARCH_CACHE_MS };
    return items;
  })();

  searchRequest = { key, promise };
  try {
    return await promise;
  } finally {
    if (searchRequest?.key === key) searchRequest = null;
  }
}

export async function requestBhoonidhiCollectionPreview(
  geometry: SatelliteGeometry,
  from: string,
  to: string,
  collectionId: string,
): Promise<{ response: Response; scene: BhoonidhiScene }> {
  const collection = getCollection(collectionId);
  if (!collection) throw new Error("BHOONIDHI_UNSUPPORTED_COLLECTION");
  const availableIds = await getAvailableBhoonidhiCollectionIds();
  const activeCollectionId = resolveAvailableBhoonidhiCollectionId(collectionId, availableIds);
  if (!activeCollectionId) throw new Error("BHOONIDHI_COLLECTION_NOT_AVAILABLE");
  const items = await searchBhoonidhiItems(geometry, from, to);
  const scenes = items
    .map(normalizeBhoonidhiScene)
    .filter((scene): scene is BhoonidhiScene => scene !== null)
    .filter((scene) => scene.collection === activeCollectionId && scene.previewUrl !== null)
    .sort((a, b) => Date.parse(b.acquiredAt) - Date.parse(a.acquiredAt));

  for (const scene of scenes.slice(0, 3)) {
    const send = async (token: string) => fetch(scene.previewUrl!, {
      headers: { Authorization: "Bearer " + token, Accept: "image/png,image/jpeg" },
      signal: AbortSignal.timeout(40_000),
    });
    let response = await send(await getAccessToken());
    if (response.status === 401) response = await send(await getAccessToken(true));
    const contentType = (response.headers.get("content-type") || "").toLowerCase();
    if (response.ok && (contentType.includes("image/png") || contentType.includes("image/jpeg"))) {
      return { response, scene };
    }
    await response.body?.cancel().catch(() => undefined);
  }
  throw new Error("BHOONIDHI_NO_PREVIEW");
}
