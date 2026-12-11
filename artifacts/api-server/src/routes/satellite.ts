import { Router } from "express";

const router = Router();

const TOKEN_URL =
  "https://identity.dataspace.copernicus.eu/auth/realms/CDSE/protocol/openid-connect/token";
const PROCESS_URL = "https://sh.dataspace.copernicus.eu/process/v1";
const CRS84 = "http://www.opengis.net/def/crs/OGC/1.3/CRS84";

type Position = [number, number, ...number[]];
type SatelliteGeometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };

let cachedAccessToken: string | null = null;
let cachedTokenExpiresAt = 0;

const TRUE_COLOR_EVALSCRIPT = [
  "//VERSION=3",
  "function setup() {",
  "  return { input: [{ bands: ['B02', 'B03', 'B04'] }], output: { bands: 3 } };",
  "}",
  "function evaluatePixel(sample) {",
  "  return [2.5 * sample.B04, 2.5 * sample.B03, 2.5 * sample.B02];",
  "}",
].join("\n");

const NDVI_EVALSCRIPT = [
  "//VERSION=3",
  "function setup() {",
  "  return {",
  "    input: [{ bands: ['B04', 'B08', 'SCL'] }],",
  "    output: { bands: 4, sampleType: 'UINT8' }",
  "  };",
  "}",
  "function evaluatePixel(sample) {",
  "  var scl = sample.SCL;",
  "  if (scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10 || scl === 11) {",
  "    return [0, 0, 0, 0];",
  "  }",
  "  var denominator = sample.B08 + sample.B04;",
  "  if (!denominator || !isFinite(denominator)) return [0, 0, 0, 0];",
  "  var ndvi = (sample.B08 - sample.B04) / denominator;",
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

function isPosition(value: unknown): value is Position {
  if (!Array.isArray(value) || value.length < 2) return false;
  const longitude = value[0];
  const latitude = value[1];
  return (
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90
  );
}

function isRing(value: unknown): value is Position[] {
  return (
    Array.isArray(value) &&
    value.length >= 4 &&
    value.every(isPosition) &&
    value[0][0] === value[value.length - 1][0] &&
    value[0][1] === value[value.length - 1][1]
  );
}

function parseGeometry(value: unknown): SatelliteGeometry | null {
  if (!value || typeof value !== "object") return null;
  const candidate = value as Record<string, unknown>;

  if (candidate.type === "Polygon" && Array.isArray(candidate.coordinates)) {
    const rings = candidate.coordinates;
    if (rings.length === 0 || !rings.every(isRing)) return null;
    return { type: "Polygon", coordinates: rings };
  }

  if (candidate.type === "MultiPolygon" && Array.isArray(candidate.coordinates)) {
    const polygons = candidate.coordinates;
    if (
      polygons.length === 0 ||
      !polygons.every(
        (polygon) =>
          Array.isArray(polygon) &&
          polygon.length > 0 &&
          polygon.every(isRing),
      )
    ) {
      return null;
    }
    return { type: "MultiPolygon", coordinates: polygons };
  }

  return null;
}

function geometryVertexCount(geometry: SatelliteGeometry): number {
  if (geometry.type === "Polygon") {
    return geometry.coordinates.reduce((total, ring) => total + ring.length, 0);
  }
  return geometry.coordinates.reduce(
    (total, polygon) =>
      total + polygon.reduce((ringTotal, ring) => ringTotal + ring.length, 0),
    0,
  );
}

function getImageDimensions(
  geometry: SatelliteGeometry,
): { width: number; height: number } {
  const positions =
    geometry.type === "Polygon"
      ? geometry.coordinates.flat()
      : geometry.coordinates.flat(2);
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
  const ratio = Math.max(0.25, Math.min(4, longitudeSpan / Math.max(latitudeSpan, 0.00001)));

  if (ratio >= 1) {
    return {
      width: 640,
      height: Math.max(160, Math.round(640 / ratio)),
    };
  }

  return {
    width: Math.max(160, Math.round(640 * ratio)),
    height: 640,
  };
}

function isValidDate(value: unknown): value is string {
  if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    return false;
  }
  const date = new Date(value + "T00:00:00.000Z");
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

async function getAccessToken(): Promise<string> {
  const clientId = process.env.CDSE_CLIENT_ID;
  const clientSecret = process.env.CDSE_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    throw new Error("SATELLITE_PROVIDER_NOT_CONFIGURED");
  }

  if (cachedAccessToken && Date.now() < cachedTokenExpiresAt) {
    return cachedAccessToken;
  }

  const form = new URLSearchParams({
    grant_type: "client_credentials",
    client_id: clientId,
    client_secret: clientSecret,
  });

  const response = await fetch(TOKEN_URL, {
    method: "POST",
    headers: {
      "Content-Type": "application/x-www-form-urlencoded",
    },
    body: form,
  });

  const payload = (await response.json().catch(() => ({}))) as {
    access_token?: string;
    expires_in?: number;
    error_description?: string;
  };

  if (!response.ok || !payload.access_token) {
    cachedAccessToken = null;
    cachedTokenExpiresAt = 0;
    throw new Error("SATELLITE_AUTH_FAILED");
  }

  cachedAccessToken = payload.access_token;
  const expiresInSeconds =
    typeof payload.expires_in === "number" ? payload.expires_in : 600;
  cachedTokenExpiresAt =
    Date.now() + Math.max(60, expiresInSeconds - 60) * 1000;

  return cachedAccessToken;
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
  });
});

router.post("/preview", async (req, res) => {
  const geometry = parseGeometry(req.body?.geometry);
  const layer = req.body?.layer;
  const from = req.body?.from;
  const to = req.body?.to;

  if (!geometry) {
    res.status(400).json({
      error: "A valid GeoJSON Polygon or MultiPolygon boundary is required.",
    });
    return;
  }

  if (geometryVertexCount(geometry) > 5000) {
    res.status(413).json({
      error: "The farm boundary is too detailed. Simplify it to 5,000 points or fewer.",
    });
    return;
  }

  if (layer !== "true-color" && layer !== "ndvi") {
    res.status(400).json({ error: "Layer must be true-color or ndvi." });
    return;
  }

  if (!isValidDate(from) || !isValidDate(to) || from > to) {
    res.status(400).json({
      error: "A valid date range is required.",
    });
    return;
  }

  const rangeDays =
    (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) /
    86_400_000;
  if (rangeDays > 60) {
    res.status(400).json({
      error: "Choose a date range of 60 days or less.",
    });
    return;
  }

  try {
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
            type: "S2L2A",
            dataFilter: {
              timeRange: {
                from: from + "T00:00:00Z",
                to: to + "T23:59:59Z",
              },
              mosaickingOrder: "leastCC",
            },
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
      evalscript:
        layer === "ndvi" ? NDVI_EVALSCRIPT : TRUE_COLOR_EVALSCRIPT,
    };

    const response = await fetch(PROCESS_URL, {
      method: "POST",
      headers: {
        Authorization: "Bearer " + accessToken,
        "Content-Type": "application/json",
        Accept: "image/png",
      },
      body: JSON.stringify(requestBody),
    });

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
            : "No usable satellite image was returned for this farm and date range. Try a wider date range or a different date window.",
      });
      return;
    }

    const contentType = response.headers.get("content-type") || "";
    if (!contentType.includes("image/")) {
      res.status(502).json({
        error: "Satellite provider returned an unexpected response.",
      });
      return;
    }

    const image = Buffer.from(await response.arrayBuffer());
    if (image.length === 0 || image.length > 8 * 1024 * 1024) {
      res.status(502).json({
        error: "Satellite image response was empty or exceeded the image limit.",
      });
      return;
    }

    res.setHeader("Content-Type", contentType);
    res.setHeader("Cache-Control", "private, max-age=300");
    res.setHeader("X-Satellite-Source", "Copernicus Sentinel-2 L2A");
    res.setHeader("X-Satellite-Layer", layer);
    res.setHeader("X-Satellite-Date-Range", from + "/" + to);
    res.send(image);
  } catch (error) {
    if (error instanceof Error && error.message === "SATELLITE_PROVIDER_NOT_CONFIGURED") {
      res.status(503).json({
        error: "Satellite imagery is not connected yet. Configure the Copernicus OAuth credentials on the API server.",
        code: "SATELLITE_PROVIDER_NOT_CONFIGURED",
      });
      return;
    }

    if (error instanceof Error && error.message === "SATELLITE_AUTH_FAILED") {
      res.status(502).json({
        error: "Copernicus authentication failed. Check the server-side OAuth credentials.",
        code: "SATELLITE_AUTH_FAILED",
      });
      return;
    }

    req.log.error({ err: error }, "Satellite preview failed");
    res.status(502).json({
      error: "Satellite imagery is temporarily unavailable. Please try again later.",
    });
  }
});

export default router;
