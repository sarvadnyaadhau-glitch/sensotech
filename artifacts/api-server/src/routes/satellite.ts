import { clerkClient, getAuth } from "@clerk/express";
import { Router, type Request } from "express";
import {
  MAX_PRIVATE_METADATA_BYTES,
  isAllowedSatelliteFarmId,
  normalizeSatelliteGeometry,
  serializedMetadataBytes,
  type SatelliteGeometry,
} from "../lib/satellite-geometry";

const router = Router();

const TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/process/v1";
const CRS84 = "http://www.opengis.net/def/crs/OGC/1.3/CRS84";
const BOUNDARIES_METADATA_KEY = "sensotechSatelliteBoundariesV1";
const MAX_IMAGE_BYTES = 8 * 1024 * 1024;
const MAX_DATE_RANGE_DAYS = 60;

interface SavedBoundary {
  geometry: SatelliteGeometry;
  updatedAt: string;
}

interface BoundaryMap {
  [farmId: string]: SavedBoundary;
}

let cachedAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;

const TRUE_COLOR_EVALSCRIPT = [
  "//VERSION=3",
  "function setup() {",
  "  return {",
  "    input: [",
  "      { bands: ['B04', 'B03', 'B02'], units: 'REFLECTANCE' },",
  "      { bands: ['SCL'], units: 'DN' }",
  "    ],",
  "    output: { bands: 4, sampleType: 'AUTO' }",
  "  };",
  "}",
  "function evaluatePixel(samples) {",
  "  var scl = samples[1].SCL;",
  "  if (scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10 || scl === 11) {",
  "    return [0, 0, 0, 0];",
  "  }",
  "  var rgb = samples[0];",
  "  return [2.5 * rgb.B04, 2.5 * rgb.B03, 2.5 * rgb.B02, 1];",
  "}",
].join("\n");

const NDVI_EVALSCRIPT = [
  "//VERSION=3",
  "function setup() {",
  "  return {",
  "    input: [",
  "      { bands: ['B04', 'B08'], units: 'REFLECTANCE' },",
  "      { bands: ['SCL'], units: 'DN' }",
  "    ],",
  "    output: { bands: 4, sampleType: 'UINT8' }",
  "  };",
  "}",
  "function evaluatePixel(samples) {",
  "  var scl = samples[1].SCL;",
  "  if (scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10 || scl === 11) {",
  "    return [0, 0, 0, 0];",
  "  }",
  "  var redBand = samples[0].B04;",
  "  var nirBand = samples[0].B08;",
  "  var denominator = nirBand + redBand;",
  "  if (!denominator || !isFinite(denominator)) return [0, 0, 0, 0];",
  "  var ndvi = (nirBand - redBand) / denominator;",
  "  var red, green, blue;",
  "  if (ndvi < 0.2) {",
  "    var t = Math.max(0, Math.min(1, (ndvi + 0.2) / 0.4));",
  "    red = 150 + 95 * t; green = 65 + 125 * t; blue = 45 + 10 * t;",
  "  } else if (ndvi < 0.5) {",
  "    var t = (ndvi - 0.2) / 0.3;",
  "    red = 245 - 150 * t; green = 190 + 35 * t; blue = 55 - 20 * t;",
  "  } else {",
  "    var t = Math.max(0, Math.min(1, (ndvi - 0.5) / 0.4));",
  "    red = 95 - 70 * t; green = 225 - 45 * t; blue = 35 + 15 * t;",
  "  }",
  "  return [Math.round(red), Math.round(green), Math.round(blue), 255];",
  "}",
].join("\n");

function getAuthUserId(req: Request): string | null {
  const { userId } = getAuth(req);
  return userId ?? null;
}

function readBoundaryMap(value: unknown): BoundaryMap {
  if (!value || typeof value !== "object" || Array.isArray(value)) return {};
  const output: BoundaryMap = {};

  for (const [farmId, rawBoundary] of Object.entries(value)) {
    if (!isAllowedSatelliteFarmId(farmId)) continue;
    if (!rawBoundary || typeof rawBoundary !== "object") continue;

    const record = rawBoundary as Record<string, unknown>;
    const geometry = normalizeSatelliteGeometry(record.geometry);
    if (!geometry || typeof record.updatedAt !== "string") continue;

    output[farmId] = {
      geometry,
      updatedAt: record.updatedAt,
    };
  }

  return output;
}

async function getUserBoundaryMap(userId: string): Promise<{
  privateMetadata: Record<string, unknown>;
  boundaries: BoundaryMap;
}> {
  const user = await clerkClient.users.getUser(userId);
  const privateMetadata = (user.privateMetadata ?? {}) as Record<string, unknown>;
  return {
    privateMetadata,
    boundaries: readBoundaryMap(privateMetadata[BOUNDARIES_METADATA_KEY]),
  };
}

function validateFarmId(value: unknown): value is string {
  return typeof value === "string" && isAllowedSatelliteFarmId(value);
}

function validDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const parsed = new Date(value + "T00:00:00.000Z");
  return (
    Number.isFinite(parsed.getTime()) &&
    parsed.toISOString().slice(0, 10) === value
  );
}

function getImageDimensions(
  geometry: SatelliteGeometry,
): { width: number; height: number } {
  const polygons =
    geometry.type === "Polygon"
      ? [geometry.coordinates]
      : geometry.coordinates;
  const positions = polygons.flat(2);
  const longitudes = positions.map((position) => position[0]);
  const latitudes = positions.map((position) => position[1]);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const meanLatitude = (minLatitude + maxLatitude) / 2;
  const longitudeSpan =
    (maxLongitude - minLongitude) * Math.cos((meanLatitude * Math.PI) / 180);
  const latitudeSpan = maxLatitude - minLatitude;
  const ratio = Math.max(
    0.25,
    Math.min(4, longitudeSpan / Math.max(latitudeSpan, 0.00001)),
  );

  if (ratio >= 1) {
    return { width: 640, height: Math.max(160, Math.round(640 / ratio)) };
  }
  return { width: Math.max(160, Math.round(640 * ratio)), height: 640 };
}

async function getAccessToken(forceRefresh = false): Promise<string> {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("SATELLITE_PROVIDER_NOT_CONFIGURED");
  }

  if (!forceRefresh && cachedAccessToken && Date.now() < cachedTokenExpiresAt) {
    return cachedAccessToken;
  }

  const form = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: form,
    signal: AbortSignal.timeout(20_000),
  });

  const payload = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
  };

  if (!response.ok || !payload.access_token) {
    cachedAccessToken = null;
    cachedTokenExpiresAt = 0;
    throw new Error("SATELLITE_AUTH_FAILED");
  }

  cachedAccessToken = payload.access_token;
  const expiresInSeconds =
    typeof payload.expires_in === "number" ? payload.expires_in : 3600;
  cachedTokenExpiresAt =
    Date.now() + Math.max(60, expiresInSeconds - 60) * 1000;

  return cachedAccessToken;
}

async function requestSatelliteImage(
  geometry: SatelliteGeometry,
  layer: "true-color" | "ndvi",
  from: string,
  to: string,
): Promise<Response> {
  const accessToken = await getAccessToken();
  const { width, height } = getImageDimensions(geometry);
  const requestBody = {
    input: {
      bounds: {
        properties: { crs: CRS84 },
        geometry,
      },
      data: [
        {
          type: "sentinel-2-l2a",
          dataFilter: {
            timeRange: {
              from: from + "T00:00:00Z",
              to: to + "T23:59:59Z",
            },
            mosaickingOrder: "leastCC",
          },
          processing: { harmonizeValues: true },
        },
      ],
    },
    output: {
      width,
      height,
      responses: [
        {
          identifier: "default",
          format: { type: "image/png" },
        },
      ],
    },
    evalscript: layer === "ndvi" ? NDVI_EVALSCRIPT : TRUE_COLOR_EVALSCRIPT,
  };

  const send = (token: string) =>
    fetch(PROCESS_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + token,
        "Content-Type": "application/json",
        Accept: "image/png",
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(60_000),
    });

  let response = await send(accessToken);
  if (response.status === 401) {
    const refreshedToken = await getAccessToken(true);
    response = await send(refreshedToken);
  }

  return response;
}

router.get("/status", (_req, res) => {
  const configured = Boolean(
    process.env.CDSE_CLIENT_ID && process.env.CDSE_CLIENT_SECRET,
  );
  res.json({
    provider: "Copernicus Data Space Ecosystem",
    collection: "Sentinel-2 L2A",
    configured,
    requiredEnvironmentVariables: configured
      ? []
      : ["CDSE_CLIENT_ID", "CDSE_CLIENT_SECRET"],
    boundaryStorage: "Clerk private account metadata",
    maximumBoundaryVertices: 200,
  });
});

router.get("/boundaries/:farmId", async (req, res) => {
  const userId = getAuthUserId(req);
  const farmId = req.params.farmId;

  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (!validateFarmId(farmId)) {
    res.status(400).json({ error: "Unknown farm." });
    return;
  }

  try {
    const { boundaries } = await getUserBoundaryMap(userId);
    res.json({ farmId, boundary: boundaries[farmId] ?? null });
  } catch (error) {
    req.log.error({ err: error }, "Could not read the saved satellite boundary");
    res.status(502).json({ error: "Could not load the saved farm boundary." });
  }
});

router.put("/boundaries/:farmId", async (req, res) => {
  const userId = getAuthUserId(req);
  const farmId = req.params.farmId;

  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (!validateFarmId(farmId)) {
    res.status(400).json({ error: "Unknown farm." });
    return;
  }

  const geometry = normalizeSatelliteGeometry(req.body?.geometry);
  if (!geometry) {
    res.status(400).json({
      error:
        "Invalid farm boundary. Use a valid GeoJSON Polygon or MultiPolygon with no more than 200 boundary points and a local farm-sized extent.",
    });
    return;
  }

  try {
    const { privateMetadata, boundaries } = await getUserBoundaryMap(userId);
    const savedBoundary: SavedBoundary = {
      geometry,
      updatedAt: new Date().toISOString(),
    };
    const nextBoundaries: BoundaryMap = {
      ...boundaries,
      [farmId]: savedBoundary,
    };
    const nextPrivateMetadata = {
      ...privateMetadata,
      [BOUNDARIES_METADATA_KEY]: nextBoundaries,
    };

    if (serializedMetadataBytes(nextPrivateMetadata) > MAX_PRIVATE_METADATA_BYTES) {
      res.status(413).json({
        error:
          "Your saved farm boundaries exceed the account storage limit. Simplify this boundary or remove an unused farm boundary.",
      });
      return;
    }

    await clerkClient.users.updateUserMetadata(userId, {
      privateMetadata: {
        [BOUNDARIES_METADATA_KEY]: {
          [farmId]: savedBoundary,
        },
      },
    });
    res.json({ farmId, boundary: savedBoundary, storage: "cloud-account" });
  } catch (error) {
    req.log.error({ err: error }, "Could not save the satellite boundary");
    res.status(502).json({
      error: "Could not save the boundary to your account. Please retry.",
    });
  }
});

router.delete("/boundaries/:farmId", async (req, res) => {
  const userId = getAuthUserId(req);
  const farmId = req.params.farmId;

  if (!userId) {
    res.status(401).json({ error: "Authentication required." });
    return;
  }
  if (!validateFarmId(farmId)) {
    res.status(400).json({ error: "Unknown farm." });
    return;
  }

  try {
    await clerkClient.users.updateUserMetadata(userId, {
      privateMetadata: {
        [BOUNDARIES_METADATA_KEY]: {
          [farmId]: null,
        },
      },
    });
    res.json({ farmId, deleted: true });
  } catch (error) {
    req.log.error({ err: error }, "Could not delete the satellite boundary");
    res.status(502).json({
      error: "Could not remove the saved boundary from your account. Please retry.",
    });
  }
});

router.post("/preview", async (req, res) => {
  const geometry = normalizeSatelliteGeometry(req.body?.geometry);
  const layer = req.body?.layer;
  const from = req.body?.from;
  const to = req.body?.to;

  if (!geometry) {
    res.status(400).json({
      error:
        "A valid farm-sized GeoJSON Polygon or MultiPolygon boundary is required.",
    });
    return;
  }
  if (layer !== "true-color" && layer !== "ndvi") {
    res.status(400).json({ error: "Layer must be true-color or ndvi." });
    return;
  }

  if (!validDate(from) || !validDate(to) || from > to) {
    res.status(400).json({ error: "A valid date range is required." });
    return;
  }
  const today = new Date().toISOString().slice(0, 10);
  if (to > today) {
    res.status(400).json({ error: "The end date cannot be in the future." });
    return;
  }

  const rangeDays =
    (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) /
    86_400_000;
  if (rangeDays > MAX_DATE_RANGE_DAYS) {
    res.status(400).json({
      error: "Choose a date range of 60 days or less.",
    });
    return;
  }

  try {
    const response = await requestSatelliteImage(geometry, layer, from, to);
    if (!response.ok) {
      const providerMessage = await response.text().catch(() => "");
      req.log.warn(
        {
          providerStatus: response.status,
          providerMessage: providerMessage.slice(0, 500),
          layer,
          from,
          to,
        },
        "Copernicus Sentinel Hub processing request failed",
      );
      res.status(response.status === 429 ? 429 : 502).json({
        error:
          response.status === 429
            ? "Satellite provider rate limit reached. Please retry later."
            : response.status === 400
              ? "Copernicus rejected the satellite processing request. Check the field boundary and try again; if it repeats, contact SENSOTECH support."
              : "No usable Sentinel-2 image was returned for this farm and date range. Try a wider date range with less cloud cover.",
      });
      return;
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("image/png")) {
      res.status(502).json({
        error: "Satellite provider returned an unexpected image format.",
      });
      return;
    }

    const image = Buffer.from(await response.arrayBuffer());
    if (image.length === 0 || image.length > MAX_IMAGE_BYTES) {
      res.status(502).json({
        error: "Satellite image response was empty or exceeded the image limit.",
      });
      return;
    }

    res.setHeader("Content-Type", "image/png");
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Satellite-Source", "Copernicus Sentinel-2 L2A");
    res.setHeader("X-Satellite-Layer", layer);
    res.setHeader("X-Satellite-Date-Range", from + "/" + to);
    res.send(image);
  } catch (error) {
    if (
      error instanceof Error &&
      error.message === "SATELLITE_PROVIDER_NOT_CONFIGURED"
    ) {
      res.status(503).json({
        error:
          "Satellite imagery is not connected yet. Configure the Copernicus OAuth credentials on the API server.",
        code: "SATELLITE_PROVIDER_NOT_CONFIGURED",
      });
      return;
    }
    if (
      error instanceof Error &&
      error.message === "SATELLITE_AUTH_FAILED"
    ) {
      res.status(502).json({
        error:
          "Copernicus authentication failed. Check the server-side OAuth credentials.",
        code: "SATELLITE_AUTH_FAILED",
      });
      return;
    }

    req.log.error({ err: error }, "Satellite preview failed");
    res.status(502).json({
      error:
        "Satellite imagery is temporarily unavailable. Please try again later.",
    });
  }
});

export default router;
