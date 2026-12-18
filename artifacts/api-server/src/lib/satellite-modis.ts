import type { SatelliteGeometry, SatellitePosition } from "./satellite-geometry";

const APPEEARS_API = "https://appeears.earthdatacloud.nasa.gov/api";
const TOKEN_SAFETY_WINDOW_MS = 5 * 60 * 1000;
const RESULT_CACHE_TTL_MS = 10 * 60 * 1000;
const MAX_CSV_BYTES = 6 * 1024 * 1024;
const TASK_ID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const MODIS_MAX_RANGE_DAYS = 1095;
export const MODIS_COLLECTION = "061";

export const MODIS_PRODUCTS = [
  {
    platform: "Terra",
    family: "vegetation",
    product: "MOD13Q1.061",
    resolution: "250 m",
    cadence: "16-day composite",
  },
  {
    platform: "Aqua",
    family: "vegetation",
    product: "MYD13Q1.061",
    resolution: "250 m",
    cadence: "16-day composite",
  },
  {
    platform: "Terra",
    family: "thermal",
    product: "MOD11A1.061",
    resolution: "1 km",
    cadence: "Daily",
  },
  {
    platform: "Aqua",
    family: "thermal",
    product: "MYD11A1.061",
    resolution: "1 km",
    cadence: "Daily",
  },
] as const;

export interface ModisSamplePoint {
  latitude: number;
  longitude: number;
}

export interface ModisVegetationPoint {
  date: string;
  terraNdvi: number | null;
  terraEvi: number | null;
  aquaNdvi: number | null;
  aquaEvi: number | null;
}

export interface ModisThermalPoint {
  date: string;
  terraDayCelsius: number | null;
  terraNightCelsius: number | null;
  aquaDayCelsius: number | null;
  aquaNightCelsius: number | null;
}

export interface ModisAnalysisResult {
  from: string;
  to: string;
  samplePoint: ModisSamplePoint;
  vegetation: ModisVegetationPoint[];
  thermal: ModisThermalPoint[];
  quality: {
    terraVegetationAccepted: number;
    terraVegetationRejected: number;
    aquaVegetationAccepted: number;
    aquaVegetationRejected: number;
    terraThermalDayAccepted: number;
    terraThermalNightAccepted: number;
    aquaThermalDayAccepted: number;
    aquaThermalNightAccepted: number;
  };
  source: "NASA LP DAAC AppEEARS · MODIS Collection 6.1";
  generatedAt: string;
  limitations: string[];
}

interface CsvTable {
  headers: string[];
  rows: string[][];
}

interface ModisCsvFile {
  fileName: string;
  content: string;
}

interface AppEearsToken {
  token: string;
  expiresAt: number;
}

interface AppEearsTaskPayload {
  task_id?: string;
  status?: string;
  message?: string;
}

export interface AppEearsTaskSubmissionDiagnostic {
  status: number;
  statusText: string;
  contentType: string;
  responsePreview: string;
}

export class AppEearsTaskSubmissionError extends Error {
  readonly diagnostic: AppEearsTaskSubmissionDiagnostic;

  constructor(diagnostic: AppEearsTaskSubmissionDiagnostic) {
    super("MODIS_TASK_SUBMIT_FAILED");
    this.name = "AppEearsTaskSubmissionError";
    this.diagnostic = diagnostic;
  }
}

/**
 * Keep enough of NASA's validation response to diagnose a rejected task,
 * while ensuring credentials and bearer tokens are never written to logs.
 */
export function sanitizeAppEearsResponsePreview(body: string): string {
  return body
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .replace(/\bBearer\s+[A-Za-z0-9._~+\/-]+=*/gi, "Bearer [REDACTED]")
    .replace(
      /("(?:access_token|refresh_token|token|password|client_secret|authorization)"\s*:\s*)"[^"]*"/gi,
      '$1"[REDACTED]"',
    )
    .replace(
      /\b(access_token|refresh_token|token|password|client_secret|authorization)\b\s*[:=]\s*["']?[^"',\s}]+["']?/gi,
      "$1=[REDACTED]",
    )
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 1200);
}

interface AppEearsBundleFile {
  file_id?: string;
  file_name?: string;
  file_type?: string;
  file_size?: number;
}

interface AppEearsBundle {
  files?: AppEearsBundleFile[];
}

let cachedToken: AppEearsToken | null = null;
let tokenRequest: Promise<string> | null = null;
const completedResultCache = new Map<string, { result: ModisAnalysisResult; expiresAt: number }>();

export function isModisConfigured(): boolean {
  return Boolean(
    process.env.NASA_EARTHDATA_USERNAME?.trim() &&
    process.env.NASA_EARTHDATA_PASSWORD,
  );
}

function readPolygons(geometry: SatelliteGeometry): SatellitePosition[][][] {
  return geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
}

function pointOnSegment(
  point: SatellitePosition,
  start: SatellitePosition,
  end: SatellitePosition,
): boolean {
  const [x, y] = point;
  const [x1, y1] = start;
  const [x2, y2] = end;
  const cross = (x - x1) * (y2 - y1) - (y - y1) * (x2 - x1);
  const tolerance = 1e-10;
  if (Math.abs(cross) > tolerance) return false;
  return (
    x >= Math.min(x1, x2) - tolerance &&
    x <= Math.max(x1, x2) + tolerance &&
    y >= Math.min(y1, y2) - tolerance &&
    y <= Math.max(y1, y2) + tolerance
  );
}

function pointInRing(point: SatellitePosition, ring: SatellitePosition[]): boolean {
  const [x, y] = point;
  let inside = false;

  for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
    const [xi, yi] = ring[i];
    const [xj, yj] = ring[j];
    if (pointOnSegment(point, ring[j], ring[i])) return true;
    const intersects =
      yi > y !== yj > y &&
      x < ((xj - xi) * (y - yi)) / ((yj - yi) || Number.EPSILON) + xi;
    if (intersects) inside = !inside;
  }

  return inside;
}

function pointInPolygon(point: SatellitePosition, polygon: SatellitePosition[][]): boolean {
  if (!polygon.length || !pointInRing(point, polygon[0])) return false;
  return !polygon.slice(1).some((hole) => pointInRing(point, hole));
}

function polygonCentroid(ring: SatellitePosition[]): SatellitePosition {
  let twiceArea = 0;
  let xNumerator = 0;
  let yNumerator = 0;

  for (let index = 0; index < ring.length - 1; index += 1) {
    const current = ring[index];
    const next = ring[index + 1];
    const cross = current[0] * next[1] - next[0] * current[1];
    twiceArea += cross;
    xNumerator += (current[0] + next[0]) * cross;
    yNumerator += (current[1] + next[1]) * cross;
  }

  if (Math.abs(twiceArea) < 1e-12) {
    const points = ring.slice(0, -1);
    return [
      points.reduce((sum, point) => sum + point[0], 0) / points.length,
      points.reduce((sum, point) => sum + point[1], 0) / points.length,
    ];
  }

  return [xNumerator / (3 * twiceArea), yNumerator / (3 * twiceArea)];
}

function polygonArea(ring: SatellitePosition[]): number {
  let twiceArea = 0;
  for (let index = 0; index < ring.length - 1; index += 1) {
    const current = ring[index];
    const next = ring[index + 1];
    twiceArea += current[0] * next[1] - next[0] * current[1];
  }
  return Math.abs(twiceArea) / 2;
}

/**
 * MODIS pixels are far larger than most farms. Use one deterministic point
 * inside the largest polygon and label every result as a farm-centre pixel
 * sample; never present it as a boundary-wide average.
 */
export function getModisFarmSamplePoint(
  geometry: SatelliteGeometry,
): ModisSamplePoint | null {
  const polygons = readPolygons(geometry)
    .filter((polygon) => polygon[0]?.length >= 4)
    .sort((a, b) => polygonArea(b[0]) - polygonArea(a[0]));

  for (const polygon of polygons) {
    const outer = polygon[0];
    const centroid = polygonCentroid(outer);
    if (pointInPolygon(centroid, polygon)) {
      return {
        longitude: Number(centroid[0].toFixed(6)),
        latitude: Number(centroid[1].toFixed(6)),
      };
    }

    const positions = outer.slice(0, -1);
    const west = Math.min(...positions.map((point) => point[0]));
    const east = Math.max(...positions.map((point) => point[0]));
    const south = Math.min(...positions.map((point) => point[1]));
    const north = Math.max(...positions.map((point) => point[1]));
    let best: SatellitePosition | null = null;
    let bestDistance = Number.POSITIVE_INFINITY;

    for (let row = 1; row <= 19; row += 1) {
      for (let column = 1; column <= 19; column += 1) {
        const candidate: SatellitePosition = [
          west + ((east - west) * column) / 20,
          south + ((north - south) * row) / 20,
        ];
        if (!pointInPolygon(candidate, polygon)) continue;
        const distance =
          (candidate[0] - centroid[0]) ** 2 +
          (candidate[1] - centroid[1]) ** 2;
        if (distance < bestDistance) {
          best = candidate;
          bestDistance = distance;
        }
      }
    }

    if (best) {
      return {
        longitude: Number(best[0].toFixed(6)),
        latitude: Number(best[1].toFixed(6)),
      };
    }

    // Very narrow parcels may not intersect the interior grid. Try a point
    // just inside the first edge, moving toward the ring's vertex-average.
    const vertexAverage: SatellitePosition = [
      positions.reduce((sum, point) => sum + point[0], 0) / positions.length,
      positions.reduce((sum, point) => sum + point[1], 0) / positions.length,
    ];
    const first = outer[0];
    for (const fraction of [0.05, 0.1, 0.2, 0.35, 0.5, 0.75]) {
      const candidate: SatellitePosition = [
        first[0] + (vertexAverage[0] - first[0]) * fraction,
        first[1] + (vertexAverage[1] - first[1]) * fraction,
      ];
      if (pointInPolygon(candidate, polygon)) {
        return {
          longitude: Number(candidate[0].toFixed(6)),
          latitude: Number(candidate[1].toFixed(6)),
        };
      }
    }
  }

  return null;
}

function appEearsDate(value: string): string {
  const [year, month, day] = value.split("-");
  return month + "-" + day + "-" + year;
}

export function buildModisTaskRequest(
  farmId: string,
  from: string,
  to: string,
  samplePoint: ModisSamplePoint,
): Record<string, unknown> {
  const layers = [
    { product: "MOD13Q1.061", layer: "_250m_16_days_NDVI" },
    { product: "MOD13Q1.061", layer: "_250m_16_days_EVI" },
    { product: "MOD13Q1.061", layer: "_250m_16_days_pixel_reliability" },
    { product: "MYD13Q1.061", layer: "_250m_16_days_NDVI" },
    { product: "MYD13Q1.061", layer: "_250m_16_days_EVI" },
    { product: "MYD13Q1.061", layer: "_250m_16_days_pixel_reliability" },
    { product: "MOD11A1.061", layer: "LST_Day_1km" },
    { product: "MOD11A1.061", layer: "LST_Night_1km" },
    { product: "MOD11A1.061", layer: "QC_Day" },
    { product: "MOD11A1.061", layer: "QC_Night" },
    { product: "MYD11A1.061", layer: "LST_Day_1km" },
    { product: "MYD11A1.061", layer: "LST_Night_1km" },
    { product: "MYD11A1.061", layer: "QC_Day" },
    { product: "MYD11A1.061", layer: "QC_Night" },
  ];

  return {
    task_type: "point",
    task_name: "SENSOTECH-MODIS-" + farmId + "-" + to.replace(/-/g, ""),
    params: {
      dates: [{ startDate: appEearsDate(from), endDate: appEearsDate(to) }],
      layers,
      coordinates: [
        {
          id: "farm-centre",
          category: farmId,
          latitude: samplePoint.latitude,
          longitude: samplePoint.longitude,
        },
      ],
    },
  };
}

async function getAppEearsToken(forceRefresh = false): Promise<string> {
  const username = process.env.NASA_EARTHDATA_USERNAME?.trim();
  const password = process.env.NASA_EARTHDATA_PASSWORD;
  if (!username || !password) throw new Error("MODIS_PROVIDER_NOT_CONFIGURED");

  if (!forceRefresh && cachedToken && Date.now() < cachedToken.expiresAt - TOKEN_SAFETY_WINDOW_MS) {
    return cachedToken.token;
  }
  if (!forceRefresh && tokenRequest) return tokenRequest;

  tokenRequest = (async () => {
    const authorization = Buffer.from(username + ":" + password, "utf8").toString("base64");
    const response = await fetch(APPEEARS_API + "/login", {
      method: "POST",
      headers: {
        Authorization: "Basic " + authorization,
        "Content-Type": "application/x-www-form-urlencoded;charset=UTF-8",
      },
      body: "grant_type=client_credentials",
      signal: AbortSignal.timeout(20_000),
    });
    const payload = (await response.json().catch(() => ({}))) as {
      token?: string;
      expiration?: string;
    };
    if (!response.ok || !payload.token) {
      cachedToken = null;
      throw new Error(response.status === 401 ? "MODIS_EARTHDATA_AUTH_FAILED" : "MODIS_LOGIN_FAILED");
    }
    const parsedExpiration = payload.expiration ? Date.parse(payload.expiration) : NaN;
    cachedToken = {
      token: payload.token,
      expiresAt: Number.isFinite(parsedExpiration)
        ? parsedExpiration
        : Date.now() + 36 * 60 * 60 * 1000,
    };
    return payload.token;
  })();

  try {
    return await tokenRequest;
  } finally {
    tokenRequest = null;
  }
}

async function appEearsFetch(path: string, init: RequestInit = {}): Promise<Response> {
  let token = await getAppEearsToken();
  const send = (bearer: string) =>
    fetch(APPEEARS_API + path, {
      ...init,
      headers: {
        ...(init.headers ?? {}),
        Authorization: "Bearer " + bearer,
      },
      signal: init.signal ?? AbortSignal.timeout(35_000),
    });

  let response = await send(token);
  if (response.status === 401) {
    token = await getAppEearsToken(true);
    response = await send(token);
  }
  return response;
}

export async function submitModisTask(
  farmId: string,
  from: string,
  to: string,
  samplePoint: ModisSamplePoint,
): Promise<string> {
  const response = await appEearsFetch("/task", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(buildModisTaskRequest(farmId, from, to, samplePoint)),
    signal: AbortSignal.timeout(45_000),
  });
  const responseText = await response.text();
  let payload: AppEearsTaskPayload = {};
  try {
    payload = JSON.parse(responseText) as AppEearsTaskPayload;
  } catch {
    // Preserve a bounded, sanitized response preview below for diagnosis.
  }

  if (!response.ok || !payload.task_id || !TASK_ID_PATTERN.test(payload.task_id)) {
    throw new AppEearsTaskSubmissionError({
      status: response.status,
      statusText: response.statusText,
      contentType: response.headers.get("content-type") ?? "unknown",
      responsePreview: sanitizeAppEearsResponsePreview(responseText),
    });
  }
  return payload.task_id;
}

function parseCsv(content: string): CsvTable {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let quoted = false;

  for (let index = 0; index < content.length; index += 1) {
    const character = content[index];
    if (quoted) {
      if (character === '"') {
        if (content[index + 1] === '"') {
          cell += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        cell += character;
      }
    } else if (character === '"') {
      quoted = true;
    } else if (character === ",") {
      row.push(cell);
      cell = "";
    } else if (character === "\n") {
      row.push(cell.replace(/\r$/, ""));
      if (row.some((value) => value.length > 0)) rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += character;
    }
  }

  if (cell.length || row.length) {
    row.push(cell.replace(/\r$/, ""));
    if (row.some((value) => value.length > 0)) rows.push(row);
  }

  return {
    headers: (rows.shift() ?? []).map((value) => value.trim()),
    rows,
  };
}

function normalizedHeader(value: string): string {
  return value.replace(/[^a-z0-9]/gi, "").toLowerCase();
}

function getColumn(headers: string[], suffix: string): number {
  const normalizedSuffix = normalizedHeader(suffix);
  return headers.findIndex((header) => normalizedHeader(header).endsWith(normalizedSuffix));
}

function finiteValue(value: string | undefined): number | null {
  if (value === undefined || value.trim() === "") return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function parseDate(value: string | undefined): string | null {
  if (!value) return null;
  const match = value.match(/^(\d{4}-\d{2}-\d{2})/);
  if (match) return match[1];
  const parsed = new Date(value);
  return Number.isFinite(parsed.getTime()) ? parsed.toISOString().slice(0, 10) : null;
}

export function scaleModisVegetationIndex(value: number | null): number | null {
  if (value === null || value < -2000 || value > 10000) return null;
  const scaled = Math.abs(value) > 1.5 ? value * 0.0001 : value;
  return Number.isFinite(scaled) && scaled >= -0.2 && scaled <= 1 ? Number(scaled.toFixed(4)) : null;
}

export function scaleModisLandSurfaceTemperature(value: number | null): number | null {
  if (value === null || value <= 0 || value >= 65_535) return null;
  const kelvin = value > 1_000 ? value * 0.02 : value > 150 ? value : null;
  if (kelvin === null) return null;
  const celsius = kelvin - 273.15;
  return celsius >= -100 && celsius <= 80 ? Number(celsius.toFixed(2)) : null;
}

/** AppEEARS pixel reliability class 0 represents good-quality VI data. */
export function isGoodModisPixelReliability(value: number | null): boolean {
  return value === 0;
}

/** Retain only best-quality thermal pixels (mandatory/data QA good and low error flags). */
export function isGoodModisThermalQa(value: number | null): boolean {
  if (value === null || value < 0 || value > 255) return false;
  const mandatory = value & 0b11;
  const dataQuality = (value >> 2) & 0b11;
  const emissivityError = (value >> 4) & 0b11;
  const temperatureError = (value >> 6) & 0b11;
  return mandatory === 0 && dataQuality === 0 && emissivityError <= 1 && temperatureError <= 1;
}

function getProductFromFilename(fileName: string): string | null {
  const normalized = fileName.toUpperCase();
  return ["MOD13Q1", "MYD13Q1", "MOD11A1", "MYD11A1"].find((product) =>
    normalized.includes(product),
  ) ?? null;
}

export function parseModisCsvFiles(
  files: ModisCsvFile[],
  from: string,
  to: string,
  samplePoint: ModisSamplePoint,
): ModisAnalysisResult {
  const vegetation = new Map<string, ModisVegetationPoint>();
  const thermal = new Map<string, ModisThermalPoint>();
  const quality = {
    terraVegetationAccepted: 0,
    terraVegetationRejected: 0,
    aquaVegetationAccepted: 0,
    aquaVegetationRejected: 0,
    terraThermalDayAccepted: 0,
    terraThermalNightAccepted: 0,
    aquaThermalDayAccepted: 0,
    aquaThermalNightAccepted: 0,
  };

  for (const file of files) {
    const product = getProductFromFilename(file.fileName);
    if (!product) continue;
    const table = parseCsv(file.content);
    if (!table.headers.length) continue;

    const dateColumn = getColumn(table.headers, "Date");
    if (dateColumn < 0) continue;

    const isVegetation = product.endsWith("13Q1");
    const isTerra = product.startsWith("MOD");
    const ndviColumn = getColumn(table.headers, "NDVI");
    const eviColumn = getColumn(table.headers, "EVI");
    const pixelReliabilityColumn = getColumn(table.headers, "pixel_reliability");
    const dayColumn = getColumn(table.headers, "LST_Day_1km");
    const nightColumn = getColumn(table.headers, "LST_Night_1km");
    const dayQaColumn = getColumn(table.headers, "QC_Day");
    const nightQaColumn = getColumn(table.headers, "QC_Night");

    for (const row of table.rows) {
      const date = parseDate(row[dateColumn]);
      if (!date || date < from || date > to) continue;

      if (isVegetation) {
        const rawNdvi = scaleModisVegetationIndex(finiteValue(row[ndviColumn]));
        const rawEvi = scaleModisVegetationIndex(finiteValue(row[eviColumn]));
        const qa = finiteValue(row[pixelReliabilityColumn]);
        const accepted = isGoodModisPixelReliability(qa) && (rawNdvi !== null || rawEvi !== null);
        if (isTerra) {
          if (accepted) quality.terraVegetationAccepted += 1;
          else quality.terraVegetationRejected += 1;
        } else {
          if (accepted) quality.aquaVegetationAccepted += 1;
          else quality.aquaVegetationRejected += 1;
        }

        const point = vegetation.get(date) ?? {
          date,
          terraNdvi: null,
          terraEvi: null,
          aquaNdvi: null,
          aquaEvi: null,
        };
        if (accepted) {
          if (isTerra) {
            point.terraNdvi = rawNdvi;
            point.terraEvi = rawEvi;
          } else {
            point.aquaNdvi = rawNdvi;
            point.aquaEvi = rawEvi;
          }
        }
        vegetation.set(date, point);
        continue;
      }

      const rawDay = scaleModisLandSurfaceTemperature(finiteValue(row[dayColumn]));
      const rawNight = scaleModisLandSurfaceTemperature(finiteValue(row[nightColumn]));
      const dayQa = finiteValue(row[dayQaColumn]);
      const nightQa = finiteValue(row[nightQaColumn]);
      const validDay = isGoodModisThermalQa(dayQa) && rawDay !== null;
      const validNight = isGoodModisThermalQa(nightQa) && rawNight !== null;
      if (isTerra) {
        if (validDay) quality.terraThermalDayAccepted += 1;
        if (validNight) quality.terraThermalNightAccepted += 1;
      } else {
        if (validDay) quality.aquaThermalDayAccepted += 1;
        if (validNight) quality.aquaThermalNightAccepted += 1;
      }

      const point = thermal.get(date) ?? {
        date,
        terraDayCelsius: null,
        terraNightCelsius: null,
        aquaDayCelsius: null,
        aquaNightCelsius: null,
      };
      if (isTerra) {
        if (validDay) point.terraDayCelsius = rawDay;
        if (validNight) point.terraNightCelsius = rawNight;
      } else {
        if (validDay) point.aquaDayCelsius = rawDay;
        if (validNight) point.aquaNightCelsius = rawNight;
      }
      thermal.set(date, point);
    }
  }

  return {
    from,
    to,
    samplePoint,
    vegetation: [...vegetation.values()].sort((a, b) => a.date.localeCompare(b.date)),
    thermal: [...thermal.values()].sort((a, b) => a.date.localeCompare(b.date)),
    quality,
    source: "NASA LP DAAC AppEEARS · MODIS Collection 6.1",
    generatedAt: new Date().toISOString(),
    limitations: [
      "This is a single MODIS sample pixel at an interior point of the largest farm polygon, not a farm-boundary average.",
      "250 m vegetation pixels cover about 6.25 hectares; 1 km thermal pixels cover about 100 hectares. Surrounding land may contribute to each sampled pixel.",
      "Vegetation indices are 16-day best-pixel composites; LST is a daily clear-sky product. Terra and Aqua have different overpass times and are not interchangeable measurements.",
      "Only best-quality QA observations are included. Missing or filtered observations are gaps, not zero values or evidence of crop decline.",
      "Land-surface temperature is surface skin temperature, not air temperature, leaf temperature, or root-zone soil temperature.",
    ],
  };
}

export async function getModisTask(taskId: string): Promise<{
  status: "pending" | "processing" | "done" | "error" | "unknown";
  progress: number | null;
  result?: ModisAnalysisResult;
  error?: string;
}> {
  if (!TASK_ID_PATTERN.test(taskId)) throw new Error("MODIS_INVALID_TASK_ID");

  const cached = completedResultCache.get(taskId);
  if (cached && Date.now() < cached.expiresAt) {
    return { status: "done", progress: 100, result: cached.result };
  }
  if (cached) completedResultCache.delete(taskId);

  const taskResponse = await appEearsFetch("/task/" + encodeURIComponent(taskId));
  const task = (await taskResponse.json().catch(() => ({}))) as AppEearsTaskPayload & {
    error?: unknown;
    summary?: { empty?: boolean; description?: string };
  };
  if (!taskResponse.ok) {
    throw new Error(taskResponse.status === 404 ? "MODIS_TASK_NOT_FOUND" : "MODIS_TASK_STATUS_FAILED");
  }

  const status = task.status;
  if (status === "pending" || status === "processing") {
    let progress: number | null = null;
    try {
      const statusResponse = await appEearsFetch("/status/" + encodeURIComponent(taskId), {
        redirect: "manual",
      });
      if (statusResponse.status === 200) {
        const rawStatus = await statusResponse.json().catch(() => null);
        const statusRecord = Array.isArray(rawStatus) ? rawStatus[0] : rawStatus;
        const summary = Number((statusRecord as { progress?: { summary?: number } } | null)?.progress?.summary);
        if (Number.isFinite(summary)) progress = Math.max(0, Math.min(100, summary));
      }
    } catch {
      // Overall task state remains valid when progress details are temporarily unavailable.
    }
    return { status, progress };
  }
  if (status === "error") {
    return {
      status: "error",
      progress: 100,
      error: "NASA AppEEARS could not complete this MODIS request. Try a shorter date range.",
    };
  }
  if (status !== "done") return { status: "unknown", progress: null };

  if (task.summary?.empty) {
    return {
      status: "error",
      progress: 100,
      error: task.summary.description || "NASA returned no usable MODIS observations for this point and date range.",
    };
  }

  const bundleResponse = await appEearsFetch("/bundle/" + encodeURIComponent(taskId));
  if (!bundleResponse.ok) throw new Error("MODIS_BUNDLE_UNAVAILABLE");
  const bundle = (await bundleResponse.json().catch(() => ({}))) as AppEearsBundle;
  const csvFiles = (bundle.files ?? []).filter((file) =>
    file.file_id &&
    file.file_name &&
    /\.csv$/i.test(file.file_name) &&
    /results\.csv$/i.test(file.file_name) &&
    file.file_size !== undefined &&
    file.file_size <= MAX_CSV_BYTES,
  );

  if (!csvFiles.length) {
    return {
      status: "error",
      progress: 100,
      error: "NASA completed the request but did not return the expected MODIS point-sample CSV files.",
    };
  }

  const contents: ModisCsvFile[] = [];
  for (const file of csvFiles.slice(0, 4)) {
    const downloadResponse = await appEearsFetch(
      "/bundle/" + encodeURIComponent(taskId) + "/" + encodeURIComponent(file.file_id!),
      { signal: AbortSignal.timeout(45_000) },
    );
    if (!downloadResponse.ok) throw new Error("MODIS_RESULT_DOWNLOAD_FAILED");
    const text = await downloadResponse.text();
    if (Buffer.byteLength(text, "utf8") > MAX_CSV_BYTES) {
      throw new Error("MODIS_RESULT_TOO_LARGE");
    }
    contents.push({ fileName: file.file_name!, content: text });
  }

  const requestResponse = await appEearsFetch("/task/" + encodeURIComponent(taskId));
  const requestData = (await requestResponse.json().catch(() => ({}))) as {
    params?: { dates?: Array<{ startDate?: string; endDate?: string }>; coordinates?: Array<{ latitude?: number; longitude?: number }> };
  };
  const point = requestData.params?.coordinates?.[0];
  const dateRange = requestData.params?.dates?.[0];
  if (
    typeof point?.latitude !== "number" ||
    typeof point?.longitude !== "number" ||
    typeof dateRange?.startDate !== "string" ||
    typeof dateRange?.endDate !== "string"
  ) {
    throw new Error("MODIS_TASK_METADATA_INVALID");
  }

  const fromParts = dateRange.startDate.split("-");
  const toParts = dateRange.endDate.split("-");
  const from = fromParts.length === 3 && fromParts[2].length === 4
    ? fromParts[2] + "-" + fromParts[0] + "-" + fromParts[1]
    : dateRange.startDate;
  const to = toParts.length === 3 && toParts[2].length === 4
    ? toParts[2] + "-" + toParts[0] + "-" + toParts[1]
    : dateRange.endDate;

  const result = parseModisCsvFiles(contents, from, to, {
    latitude: point.latitude,
    longitude: point.longitude,
  });
  completedResultCache.set(taskId, {
    result,
    expiresAt: Date.now() + RESULT_CACHE_TTL_MS,
  });
  return { status: "done", progress: 100, result };
}
