import { inflateSync } from "node:zlib";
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
    format: "image/png",
  },
  {
    id: "modis-aqua-true-color",
    layerId: "MODIS_Aqua_CorrectedReflectance_TrueColor",
    label: "MODIS Aqua · True colour",
    description: "Afternoon regional optical context",
    resolution: "250 m",
    limitation: "A 250 m pixel covers 6.25 hectares. Small farms may occupy only part of one pixel; use this for regional context, not field-level diagnosis.",
    format: "image/png",
  },
  {
    id: "viirs-snpp-true-color",
    layerId: "VIIRS_SNPP_CorrectedReflectance_TrueColor",
    label: "VIIRS SNPP · True colour",
    description: "Daily regional optical context",
    resolution: "375 m",
    limitation: "This coarse browse image is useful for regional context only. It cannot resolve individual small farms or diagnose crop stress within a field.",
    format: "image/png",
  },
  {
    id: "landsat-8-9-hls-l30",
    layerId: "HLS_L30_Nadir_BRDF_Adjusted_Reflectance",
    label: "Landsat 8/9 · HLS L30 reflectance",
    description: "30 m · Harmonized surface reflectance",
    resolution: "30 m",
    limitation: "HLS L30 is a 30 m harmonized surface-reflectance product derived from Landsat 8/9. A 30 m pixel covers 900 m², so a one-acre field contains only about 4–5 pixels. Use it for broad field patterns, not plant-level diagnosis or exact fertilizer decisions.",
    format: "image/png",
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
  {
    id: "gpm-imerg-rainfall-rate",
    layerId: "IMERG_Precipitation_Rate_30min",
    label: "GPM IMERG · 30-minute rainfall rate",
    description: "Satellite-derived rainfall-rate estimate for regional weather and pest-risk context",
    resolution: "0.1° · about 10–11 km",
    limitation: "A grid cell is roughly 100 km² near Maharashtra. It is a satellite/gauge-calibrated area estimate, not a farm rain gauge; use Open-Meteo and local observations for field decisions. Final and near-real-time IMERG runs can have different latency and quality.",
    format: "image/png",
  },
  {
    id: "smap-day-soil-moisture",
    layerId: "SMAP_L2_Passive_Enhanced_Day_Soil_Moisture_Option3",
    label: "SMAP · Day surface soil moisture",
    description: "Regional surface-soil-moisture context for drought and wetness monitoring",
    resolution: "9 km",
    limitation: "SMAP senses approximately the top 0–5 cm at coarse regional resolution. A 9 km pixel covers about 81 km²; it cannot identify water-stressed zones inside a small farm or root-zone moisture.",
    format: "image/png",
  },
  {
    id: "smap-night-soil-moisture",
    layerId: "SMAP_L2_Passive_Enhanced_Night_Soil_Moisture_Option3",
    label: "SMAP · Night surface soil moisture",
    description: "Regional night-time surface-soil-moisture context",
    resolution: "9 km",
    limitation: "SMAP senses approximately the top 0–5 cm at coarse regional resolution. A 9 km pixel covers about 81 km²; it cannot identify water-stressed zones inside a small farm or root-zone moisture.",
    format: "image/png",
  },
] as const;

export type NasaGibsLayer = (typeof NASA_GIBS_LAYERS)[number]["id"];

/**
 * NASA GIBS publishes the available time extent for every time-varying layer
 * in WMS GetCapabilities. Use that catalogue instead of assuming a fixed
 * publication delay, so SENSOTECH can request the newest published date.
 */
const GIBS_WMS_URL = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi";
const GIBS_CAPABILITIES_TTL_MS = 15 * 60 * 1000;

let capabilitiesCache: { xml: string; expiresAt: number } | null = null;
let capabilitiesRequest: Promise<string> | null = null;

interface GibsLayerTimeNode {
  name: string | null;
  extents: string[];
  defaults: string[];
  parent: GibsLayerTimeNode | null;
}

function decodeXmlText(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function getLatestDateFromExtent(extent: string, notAfter: string): string | null {
  let latest: string | null = null;
  const tokens = extent.split(",").map((part) => part.trim()).filter(Boolean);

  for (const token of tokens) {
    const parts = token.split("/");
    if (parts.length === 1) {
      const date = parts[0].match(/^\d{4}-\d{2}-\d{2}/)?.[0];
      if (date && date <= notAfter && (!latest || date > latest)) latest = date;
      continue;
    }

    const start = parts[0].match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    const end = parts[1].match(/^\d{4}-\d{2}-\d{2}/)?.[0];
    if (!start || !end || start > end || start > notAfter) continue;

    let candidate = end <= notAfter ? end : start;
    if (end > notAfter && parts[2]) {
      const period = parts[2].match(
        /^P(?:(\d+)Y)?(?:(\d+)M)?(?:(\d+)W)?(?:(\d+)D)?$/i,
      );
      if (period && period.slice(1).some((part) => Number(part || 0) > 0)) {
        const yearsPerStep = Number(period[1] || 0);
        const monthsPerStep = Number(period[2] || 0);
        const daysPerStep = Number(period[3] || 0) * 7 + Number(period[4] || 0);
        const startDate = new Date(start + "T00:00:00Z");
        const originalDay = startDate.getUTCDate();
        const startMonth = startDate.getUTCFullYear() * 12 + startDate.getUTCMonth();
        const limitMs = Date.parse(notAfter + "T00:00:00Z");

        if (yearsPerStep === 0 && monthsPerStep === 0 && daysPerStep > 0) {
          const elapsedDays = Math.floor(
            (limitMs - startDate.getTime()) / 86_400_000,
          );
          const steps = Math.floor(elapsedDays / daysPerStep);
          candidate = new Date(
            startDate.getTime() + steps * daysPerStep * 86_400_000,
          ).toISOString().slice(0, 10);
        } else {
          // For month/year cadence, calculate each date from the original
          // start anchor so month-end clamping does not accumulate drift.
          for (let step = 1; step <= 100_000; step += 1) {
            const totalMonths =
              startMonth + step * (yearsPerStep * 12 + monthsPerStep);
            const year = Math.floor(totalMonths / 12);
            const month = totalMonths % 12;
            const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
            const date = new Date(
              Date.UTC(
                year,
                month,
                Math.min(originalDay, daysInMonth) + step * daysPerStep,
              ),
            ).toISOString().slice(0, 10);
            if (date > notAfter || date > end) break;
            candidate = date;
          }
        }
      }
    }

    if (
      candidate >= start &&
      candidate <= end &&
      candidate <= notAfter &&
      (!latest || candidate > latest)
    ) {
      latest = candidate;
    }
  }

  return latest;
}

function getLayerTimeValues(xml: string, layerId: string): string[] | null {
  const stack: GibsLayerTimeNode[] = [];
  let target: GibsLayerTimeNode | null = null;
  const tokenPattern =
    /<Layer\b[^>]*>|<\/Layer\s*>|<(?:\w+:)?Name\b[^>]*>[\s\S]*?<\/(?:\w+:)?Name\s*>|<(?:\w+:)?Extent\b([^>]*)>([\s\S]*?)<\/(?:\w+:)?Extent\s*>/gi;

  for (const match of xml.matchAll(tokenPattern)) {
    const token = match[0];
    if (/^<Layer\b/i.test(token)) {
      stack.push({
        name: null,
        extents: [],
        defaults: [],
        parent: stack.length ? stack[stack.length - 1] : null,
      });
      continue;
    }
    if (/^<\/Layer/i.test(token)) {
      const node = stack.pop();
      if (node?.name === layerId) {
        target = node;
        break;
      }
      continue;
    }
    const current = stack[stack.length - 1];
    if (!current) continue;

    if (/^<(?:\w+:)?Name\b/i.test(token)) {
      // A WMS Layer can contain nested Style/Name elements after its real
      // direct-child Name. Never let <Style><Name>default</Name> overwrite
      // the actual layer identifier.
      if (current.name === null) {
        const name = token.replace(/^<[\s\S]*?>/, "").replace(/<\/[\s\S]*$/, "");
        current.name = decodeXmlText(name.trim());
      }
      continue;
    }

    const attributes = match[1] ?? "";
    if (!/\bname\s*=\s*(['"])time\1/i.test(attributes)) continue;
    const value = decodeXmlText((match[2] ?? "").trim());
    if (value) current.extents.push(value);
    const defaultMatch = attributes.match(/\bdefault\s*=\s*(['"])(.*?)\1/i);
    if (defaultMatch?.[2]) current.defaults.push(decodeXmlText(defaultMatch[2]));
  }

  if (!target) return null;
  const values: string[] = [];
  let node: GibsLayerTimeNode | null = target;
  while (node) {
    values.push(...node.extents, ...node.defaults);
    node = node.parent;
  }
  return values;
}

/**
 * Return recent published dates for one exact GIBS layer, newest first.
 * The dates are selected from the layer's own WMS time extent (including
 * inherited parent extents), not guessed from a fixed delay.
 */
export function parseRecentGibsLayerDates(
  xml: string,
  layerId: string,
  notAfter: string,
  limit = 12,
): string[] {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(notAfter) || !Number.isInteger(limit) || limit < 1) {
    return [];
  }
  const values = getLayerTimeValues(xml, layerId);
  if (!values) return [];

  const dates: string[] = [];
  let upperDate = notAfter;
  const maxDates = Math.min(limit, 32);
  while (dates.length < maxDates) {
    let latest: string | null = null;
    for (const value of values) {
      const date = getLatestDateFromExtent(value, upperDate);
      if (date && (!latest || date > latest)) latest = date;
    }
    if (!latest || dates.includes(latest)) break;
    dates.push(latest);
    upperDate = new Date(Date.parse(latest + "T00:00:00.000Z") - 86_400_000)
      .toISOString()
      .slice(0, 10);
  }
  return dates;
}

/** Parse a WMS GetCapabilities document and return the layer's newest date. */
export function parseLatestGibsLayerDate(
  xml: string,
  layerId: string,
  notAfter: string,
): string | null {
  return parseRecentGibsLayerDates(xml, layerId, notAfter, 1)[0] ?? null;
}

const PNG_SIGNATURE = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

function paethPredictor(left: number, up: number, upperLeft: number): number {
  const estimate = left + up - upperLeft;
  const leftDistance = Math.abs(estimate - left);
  const upDistance = Math.abs(estimate - up);
  const upperLeftDistance = Math.abs(estimate - upperLeft);
  if (leftDistance <= upDistance && leftDistance <= upperLeftDistance) return left;
  if (upDistance <= upperLeftDistance) return up;
  return upperLeft;
}

/**
 * WMS can return HTTP 200 with a valid PNG that is entirely transparent or
 * black when a published date has no usable pixels around the requested farm.
 * Decode ordinary 8-bit PNGs and reject those no-data previews before display.
 */
export function isUsableNasaGibsPng(image: Uint8Array): boolean {
  try {
    const png = Buffer.from(image);
    if (png.length < 45 || !png.subarray(0, 8).equals(PNG_SIGNATURE)) return false;

    let width = 0;
    let height = 0;
    let bitDepth = 0;
    let colorType = -1;
    let interlace = -1;
    let palette: Buffer | null = null;
    let paletteAlpha: Buffer | null = null;
    const compressedData: Buffer[] = [];

    let offset = 8;
    while (offset + 12 <= png.length) {
      const length = png.readUInt32BE(offset);
      const type = png.toString("ascii", offset + 4, offset + 8);
      const dataStart = offset + 8;
      const dataEnd = dataStart + length;
      if (dataEnd + 4 > png.length) return false;
      const chunk = png.subarray(dataStart, dataEnd);

      if (type === "IHDR") {
        if (length !== 13) return false;
        width = chunk.readUInt32BE(0);
        height = chunk.readUInt32BE(4);
        bitDepth = chunk[8];
        colorType = chunk[9];
        interlace = chunk[12];
      } else if (type === "PLTE") {
        palette = Buffer.from(chunk);
      } else if (type === "tRNS") {
        paletteAlpha = Buffer.from(chunk);
      } else if (type === "IDAT") {
        compressedData.push(Buffer.from(chunk));
      } else if (type === "IEND") {
        break;
      }
      offset = dataEnd + 4;
    }

    const channelsByType: Record<number, number> = {
      0: 1,
      2: 3,
      3: 1,
      4: 2,
      6: 4,
    };
    const channels = channelsByType[colorType];
    if (
      !width ||
      !height ||
      width > 4096 ||
      height > 4096 ||
      width * height > 4_000_000 ||
      bitDepth !== 8 ||
      interlace !== 0 ||
      !channels ||
      compressedData.length === 0 ||
      (colorType === 3 && (!palette || palette.length < 3 || palette.length % 3 !== 0))
    ) {
      return false;
    }

    const rowBytes = width * channels;
    const inflated = inflateSync(Buffer.concat(compressedData));
    if (inflated.length !== height * (rowBytes + 1)) return false;
    const pixels = Buffer.alloc(height * rowBytes);

    for (let y = 0; y < height; y += 1) {
      const sourceRow = y * (rowBytes + 1);
      const filter = inflated[sourceRow];
      if (filter > 4) return false;
      const targetRow = y * rowBytes;
      const priorRow = targetRow - rowBytes;

      for (let x = 0; x < rowBytes; x += 1) {
        const raw = inflated[sourceRow + 1 + x];
        const left = x >= channels ? pixels[targetRow + x - channels] : 0;
        const up = y > 0 ? pixels[priorRow + x] : 0;
        const upperLeft =
          y > 0 && x >= channels ? pixels[priorRow + x - channels] : 0;
        let predictor = 0;

        if (filter === 1) predictor = left;
        else if (filter === 2) predictor = up;
        else if (filter === 3) predictor = Math.floor((left + up) / 2);
        else if (filter === 4) predictor = paethPredictor(left, up, upperLeft);

        pixels[targetRow + x] = (raw + predictor) & 0xff;
      }
    }

    let visiblePixels = 0;
    let nonBlackPixels = 0;
    const totalPixels = width * height;

    for (let index = 0; index < totalPixels; index += 1) {
      const pixelOffset = index * channels;
      let red = 0;
      let green = 0;
      let blue = 0;
      let alpha = 255;

      if (colorType === 0) {
        red = green = blue = pixels[pixelOffset];
      } else if (colorType === 2) {
        red = pixels[pixelOffset];
        green = pixels[pixelOffset + 1];
        blue = pixels[pixelOffset + 2];
      } else if (colorType === 3) {
        const paletteIndex = pixels[pixelOffset];
        const paletteOffset = paletteIndex * 3;
        if (paletteOffset + 2 >= (palette?.length ?? 0)) return false;
        red = palette![paletteOffset];
        green = palette![paletteOffset + 1];
        blue = palette![paletteOffset + 2];
        alpha = paletteAlpha?.[paletteIndex] ?? 255;
      } else if (colorType === 4) {
        red = green = blue = pixels[pixelOffset];
        alpha = pixels[pixelOffset + 1];
      } else {
        red = pixels[pixelOffset];
        green = pixels[pixelOffset + 1];
        blue = pixels[pixelOffset + 2];
        alpha = pixels[pixelOffset + 3];
      }

      if (alpha > 8) {
        visiblePixels += 1;
        if (Math.max(red, green, blue) > 4) nonBlackPixels += 1;
      }
    }

    const minimumUsefulPixels = Math.max(10, Math.ceil(totalPixels * 0.001));
    return (
      visiblePixels >= minimumUsefulPixels &&
      nonBlackPixels >= minimumUsefulPixels
    );
  } catch {
    return false;
  }
}

async function fetchGibsCapabilities(): Promise<string> {
  if (capabilitiesCache && capabilitiesCache.expiresAt > Date.now()) {
    return capabilitiesCache.xml;
  }
  if (capabilitiesRequest) return capabilitiesRequest;

  capabilitiesRequest = (async () => {
    const query = new URLSearchParams({
      SERVICE: "WMS",
      VERSION: "1.1.1",
      REQUEST: "GetCapabilities",
    });
    const response = await fetch(GIBS_WMS_URL + "?" + query.toString(), {
      headers: { Accept: "application/xml,text/xml" },
      signal: AbortSignal.timeout(30_000),
    });
    if (!response.ok) throw new Error("NASA_GIBS_CAPABILITIES_FAILED_" + response.status);
    const xml = await response.text();
    if (!/<(?:\w+:)?WMS_Capabilities\b|<WMT_MS_Capabilities\b/i.test(xml)) {
      throw new Error("NASA_GIBS_CAPABILITIES_INVALID");
    }
    capabilitiesCache = {
      xml,
      expiresAt: Date.now() + GIBS_CAPABILITIES_TTL_MS,
    };
    return xml;
  })();

  try {
    return await capabilitiesRequest;
  } finally {
    capabilitiesRequest = null;
  }
}

export async function findRecentNasaGibsDates(
  layer: NasaGibsLayer,
  notAfter: string,
  limit = 12,
): Promise<string[]> {
  const xml = await fetchGibsCapabilities();
  const dates = parseRecentGibsLayerDates(
    xml,
    getNasaGibsLayer(layer).layerId,
    notAfter,
    limit,
  );
  if (!dates.length) throw new Error("NASA_GIBS_NO_AVAILABLE_DATE");
  return dates;
}

export async function findLatestNasaGibsDate(
  layer: NasaGibsLayer,
  notAfter: string,
): Promise<string> {
  const latest = (await findRecentNasaGibsDates(layer, notAfter, 1))[0];
  if (!latest) throw new Error("NASA_GIBS_NO_AVAILABLE_DATE");
  return latest;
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

export function getNasaGibsBounds(geometry: SatelliteGeometry) {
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
  const bounds = getNasaGibsBounds(geometry);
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
 * Request the newest published NASA GIBS image with usable local pixels.
 * If the newest global layer date is empty over the farm, step back through
 * recent dates published for that same layer and return the first usable PNG.
 */
export async function requestNasaGibsImage(
  geometry: SatelliteGeometry,
  layer: NasaGibsLayer,
  notAfter: string,
): Promise<{ response: Response; imageDate: string }> {
  const definition = getNasaGibsLayer(layer);
  const imageDates = await findRecentNasaGibsDates(layer, notAfter, 12);
  const bounds = getNasaGibsBounds(geometry);
  const { width, height } = getImageDimensions(geometry);

  for (const imageDate of imageDates) {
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
      FORMAT: "image/png",
      TRANSPARENT: "TRUE",
      TIME: imageDate,
    });

    const providerResponse = await fetch(GIBS_WMS_URL + "?" + query.toString(), {
      headers: { Accept: "image/png" },
      signal: AbortSignal.timeout(45_000),
    });

    if (providerResponse.status === 429) {
      throw new Error("NASA_GIBS_RATE_LIMIT");
    }
    if (!providerResponse.ok) continue;

    const contentType = providerResponse.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("image/png")) continue;

    const imageBytes = Buffer.from(await providerResponse.arrayBuffer());
    if (!imageBytes.length || imageBytes.length > 8 * 1024 * 1024) continue;
    if (!isUsableNasaGibsPng(imageBytes)) continue;

    return {
      response: new Response(imageBytes, {
        status: 200,
        headers: { "Content-Type": "image/png" },
      }),
      imageDate,
    };
  }

  throw new Error("NASA_GIBS_NO_LOCAL_IMAGE");
}

