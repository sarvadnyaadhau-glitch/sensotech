import type { SatelliteGeometry } from "./satellite-geometry";

export const ECOSTRESS_COLLECTION = "ECO_L2T_LSTE";
export const ECOSTRESS_VERSION = "003";
export const ECOSTRESS_LAYER_ID = "ecostress-iss-thermal";

export function isEcostressLayer(value: unknown): value is typeof ECOSTRESS_LAYER_ID {
  return value === ECOSTRESS_LAYER_ID;
}
export const ECOSTRESS_LOOKBACK_DAYS = 60;

const CMR_GRANULE_SEARCH = "https://cmr.earthdata.nasa.gov/search/granules.umm_json";
const LP_DAAC_BROWSE_HOST = "data.lpdaac.earthdatacloud.nasa.gov";

type JsonRecord = Record<string, unknown>;

export interface EcostressGranule {
  granuleId: string;
  acquisitionDate: string;
  browseUrl: string;
}

function asRecord(value: unknown): JsonRecord | null {
  return value && typeof value === "object" && !Array.isArray(value)
    ? (value as JsonRecord)
    : null;
}

function getGeometryBounds(geometry: SatelliteGeometry) {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const positions = polygons.flat(2);
  const longitudes = positions.map((position) => position[0]);
  const latitudes = positions.map((position) => position[1]);

  return {
    west: Math.min(...longitudes),
    south: Math.min(...latitudes),
    east: Math.max(...longitudes),
    north: Math.max(...latitudes),
  };
}

function dateOnly(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : null;
}

function safePreviewUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  try {
    const url = new URL(value);
    if (
      url.protocol !== "https:" ||
      url.hostname !== LP_DAAC_BROWSE_HOST ||
      !/^\/lp-prod-public\/ECO_L2T_LSTE\.003\/.+\.(png|jpe?g)$/i.test(url.pathname)
    ) {
      return null;
    }
    return url.toString();
  } catch {
    return null;
  }
}

function buildPublicBrowseUrl(granuleId: string): string | null {
  if (!/^ECOv003_L2T_LSTE_[A-Za-z0-9_]+$/.test(granuleId)) return null;
  const encodedId = encodeURIComponent(granuleId);
  return (
    "https://" +
    LP_DAAC_BROWSE_HOST +
    "/lp-prod-public/ECO_L2T_LSTE.003/" +
    encodedId +
    "/" +
    encodedId +
    ".png"
  );
}

/** Build a CMR spatial + temporal query for the saved farm boundary. */
export function buildEcostressSearchUrl(
  geometry: SatelliteGeometry,
  requestedDate: string,
): string {
  const bounds = getGeometryBounds(geometry);
  const end = new Date(requestedDate + "T23:59:59.000Z");
  const start = new Date(end.getTime() - ECOSTRESS_LOOKBACK_DAYS * 86_400_000);
  const startDate = start.toISOString().slice(0, 10) + "T00:00:00Z";
  const endDate = requestedDate + "T23:59:59Z";

  const query = new URLSearchParams({
    short_name: ECOSTRESS_COLLECTION,
    version: ECOSTRESS_VERSION,
    bounding_box: [bounds.west, bounds.south, bounds.east, bounds.north].join(","),
    temporal: startDate + "," + endDate,
    browsable: "true",
    page_size: "100",
  });
  return CMR_GRANULE_SEARCH + "?" + query.toString();
}

/** Select the newest spatially matched granule with a public browse image. */
export function selectEcostressGranule(value: unknown): EcostressGranule | null {
  const top = asRecord(value);
  const items = Array.isArray(top?.items) ? top.items : [];
  const candidates: EcostressGranule[] = [];

  for (const item of items) {
    const root = asRecord(item);
    const umm = asRecord(root?.umm);
    if (!umm) continue;

    const rawId = umm.GranuleUR;
    if (typeof rawId !== "string") continue;
    const granuleId = rawId.replace(/\.(h5|hdf5|tif|tiff|png|jpg|jpeg)$/i, "");
    if (!/^ECOv003_L2T_LSTE_[A-Za-z0-9_]+$/.test(granuleId)) continue;

    const temporal = asRecord(umm.TemporalExtent);
    const range = asRecord(temporal?.RangeDateTime);
    const acquisitionDate =
      dateOnly(range?.BeginningDateTime) ??
      dateOnly(temporal?.SingleDateTime) ??
      dateOnly(range?.EndingDateTime);
    if (!acquisitionDate) continue;

    const relatedUrls = Array.isArray(umm.RelatedUrls) ? umm.RelatedUrls : [];
    const browseLink = relatedUrls
      .map(asRecord)
      .find((link) => {
        const type = typeof link?.Type === "string" ? link.Type.toUpperCase() : "";
        return type === "GET RELATED VISUALIZATION";
      });
    const browseUrl =
      safePreviewUrl(browseLink?.URL) ?? buildPublicBrowseUrl(granuleId);
    if (!browseUrl) continue;

    candidates.push({ granuleId, acquisitionDate, browseUrl });
  }

  candidates.sort((a, b) => b.acquisitionDate.localeCompare(a.acquisitionDate));
  return candidates[0] ?? null;
}

/**
 * Fetch a browse PNG from NASA LP DAAC for the latest matching 70 m ECOSTRESS
 * LST granule. This is a visualization preview, not calibrated pixel analytics.
 */
export async function requestEcostressPreview(
  geometry: SatelliteGeometry,
  requestedDate: string,
): Promise<{ response: Response; granule: EcostressGranule }> {
  const searchResponse = await fetch(buildEcostressSearchUrl(geometry, requestedDate), {
    headers: { Accept: "application/vnd.nasa.cmr.umm_results+json" },
    signal: AbortSignal.timeout(25_000),
  });
  if (!searchResponse.ok) {
    throw new Error("ECOSTRESS_CMR_SEARCH_FAILED_" + searchResponse.status);
  }

  const searchResults = await searchResponse.json().catch(() => null);
  const granule = selectEcostressGranule(searchResults);
  if (!granule) {
    throw new Error("ECOSTRESS_NO_SCENE");
  }

  const response = await fetch(granule.browseUrl, {
    headers: { Accept: "image/png,image/jpeg" },
    signal: AbortSignal.timeout(35_000),
  });
  return { response, granule };
}
