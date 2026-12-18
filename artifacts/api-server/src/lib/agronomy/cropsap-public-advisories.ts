/**
 * Public CROPSAP farmer-advisory register integration.
 *
 * Canonical public dashboard: https://cropsap.maharashtra.gov.in/
 * The portal identifies its advisory data as maintained by the Director of
 * Extension, Department of Agriculture, Pune, Government of Maharashtra.
 *
 * This integration returns surveillance metadata only. It deliberately never
 * forwards the portal's raw treatment text, pesticide names, quantities,
 * concentrations or spray schedules to Gemini.
 */

export type CropsapOption = { id: string; name: string };

export type CropsapAdvisory = {
  id: string;
  advisoryDate: string;
  crop: string;
  pest: string;
  incidenceStatus: string;
  district: string;
  taluka: string;
  village: string;
};

export type CropsapQuery = {
  districtId?: string | null;
  cropId?: string | null;
  talukaId?: string | null;
  villageId?: string | null;
  page?: number;
};

export type CropsapContext = {
  available: boolean;
  sourceUrl: string;
  retrievedAt: string;
  district?: CropsapOption;
  crop?: CropsapOption;
  totalAdvisories: number;
  advisories: CropsapAdvisory[];
  promptContext: string;
  notice: string;
  staleRecordsExcluded: number;
};

export type CropsapFilterOptions = {
  crops: CropsapOption[];
  districts: CropsapOption[];
  sourceUrl: string;
  retrievedAt: string;
};

const BASE_URL = "https://cropsap.maharashtra.gov.in/";
export const CROPSAP_PUBLIC_SOURCE_URL = BASE_URL;
export const HORTSAP_PORTAL_URL = "https://nriipm.res.in/Horticulture/Default.aspx";
const CACHE_TTL_MS = 10 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 9000;
const MAX_HTML_BYTES = 2_000_000;
const MAX_ADVISORIES = 10;
const MAX_AGE_DAYS = 60;

const cache = new Map<string, { expiresAt: number; value: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

function decodeHtml(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_match, code: string) => String.fromCodePoint(Number(code)))
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => String.fromCodePoint(parseInt(code, 16)));
}

function htmlText(value: string): string {
  return decodeHtml(
    value
      .replace(/<br\s*\/?>/gi, "\n")
      .replace(/<\/p\s*>/gi, "\n")
      .replace(/<[^>]*>/g, " "),
  )
    .replace(/[\t\r ]+/g, " ")
    .replace(/ *\n */g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function normalized(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().replace(/\s+/g, " ");
}

function validId(value: unknown): string | null {
  if (typeof value !== "string" && typeof value !== "number") return null;
  const text = String(value).trim();
  return /^\d{1,8}$/.test(text) ? text : null;
}

function parseOptions(html: string, selectName: string): CropsapOption[] {
  const selectPattern = new RegExp(
    `<select\\b[^>]*\\bname=["']${selectName}["'][^>]*>([\\s\\S]*?)<\\/select>`,
    "i",
  );
  const match = html.match(selectPattern);
  if (!match) return [];

  const options: CropsapOption[] = [];
  for (const option of match[1].matchAll(/<option\b([^>]*)>([\s\S]*?)<\/option>/gi)) {
    const value = option[1].match(/\bvalue=["']([^"']+)["']/i)?.[1] ?? "";
    const id = validId(decodeHtml(value));
    const name = htmlText(option[2]);
    if (!id || !name || normalized(name).startsWith("select ")) continue;
    if (!options.some((item) => item.id === id)) options.push({ id, name });
  }
  return options;
}

export function parseCropsapFilters(html: string): Omit<CropsapFilterOptions, "retrievedAt" | "sourceUrl"> {
  return {
    crops: parseOptions(html, "crop_id"),
    districts: parseOptions(html, "district_id"),
  };
}

function parseDate(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) return null;
  return date.toISOString().slice(0, 10);
}

function parseCount(html: string): number {
  const match = htmlText(html).match(/Showing\s+\d+\s*-\s*\d+\s+of\s+([\d,]+)\s+advisories/i);
  return match ? Number(match[1].replace(/,/g, "")) : 0;
}

export function parseCropsapAdvisories(html: string): {
  advisories: CropsapAdvisory[];
  totalAdvisories: number;
} {
  const tables = [...html.matchAll(/<table\b[\s\S]*?<\/table>/gi)].map((item) => item[0]);
  const table = tables.find((item) =>
    /Advisory Date/i.test(item) && /Pest Name/i.test(item) && /Detail Advisory/i.test(item)
  );
  if (!table) return { advisories: [], totalAdvisories: parseCount(html) };

  const tbody = table.match(/<tbody\b[^>]*>([\s\S]*?)<\/tbody>/i)?.[1] ?? "";
  const rows: CropsapAdvisory[] = [];
  const seen = new Set<string>();

  for (const row of tbody.matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) => cell[1]);
    if (cells.length < 7) continue;

    const advisoryDate = parseDate(htmlText(cells[0]));
    const crop = htmlText(cells[1]);
    const pest = htmlText(cells[2]);
    const incidenceStatus = htmlText(cells[3]);
    const district = htmlText(cells[4]);
    const taluka = htmlText(cells[5]);
    const village = htmlText(cells[6]);

    if (!advisoryDate || !crop || !pest || !district || !taluka || !village) continue;
    const key = [
      advisoryDate, crop, pest, incidenceStatus, district, taluka, village,
      htmlText(cells[7] ?? ""), htmlText(cells[8] ?? ""),
    ].join("|");
    if (seen.has(key)) continue;
    seen.add(key);

    rows.push({
      id: key.split("|").slice(0, 7).map(normalized).join("-") + "-" + rows.length,
      advisoryDate,
      crop,
      pest,
      incidenceStatus: incidenceStatus || "Not stated",
      district,
      taluka,
      village,
    });
  }

  return {
    advisories: rows.slice(0, MAX_ADVISORIES),
    totalAdvisories: parseCount(html) || rows.length,
  };
}

function buildSourceUrl(query: CropsapQuery = {}): string {
  const url = new URL(BASE_URL);
  const districtId = validId(query.districtId);
  const cropId = validId(query.cropId);
  const talukaId = validId(query.talukaId);
  const villageId = validId(query.villageId);
  const requestedPage = query.page ?? 1;
  const page = Number.isInteger(requestedPage) && requestedPage >= 1 && requestedPage <= 353
    ? requestedPage
    : 1;
  if (districtId) url.searchParams.set("district_id", districtId);
  if (cropId) url.searchParams.set("crop_id", cropId);
  if (talukaId) url.searchParams.set("taluka_id", talukaId);
  if (villageId) url.searchParams.set("village_id", villageId);
  if (page > 1) url.searchParams.set("page", String(page));
  return url.toString();
}

async function fetchHtml(url: string): Promise<string> {
  const cached = cache.get(url);
  if (cached && cached.expiresAt > Date.now()) return cached.value as string;
  const pending = inFlight.get(url);
  if (pending) return (await pending) as string;

  const request = (async () => {
    const response = await fetch(url, {
      method: "GET",
      headers: {
        Accept: "text/html",
        "User-Agent": "SENSOTECH Public Advisory Reader/1.0",
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`CROPSAP public page returned HTTP ${response.status}`);
    const finalUrl = new URL(response.url || url);
    if (finalUrl.protocol !== "https:" || finalUrl.hostname !== "cropsap.maharashtra.gov.in") {
      throw new Error("CROPSAP public page redirected outside its verified HTTPS hostname.");
    }
    const html = await response.text();
    if (html.length > MAX_HTML_BYTES) throw new Error("CROPSAP public page exceeded the allowed response size.");
    if (!html.includes("CROPSAP Dashboard")) throw new Error("Unexpected CROPSAP public page content.");
    cache.set(url, { expiresAt: Date.now() + CACHE_TTL_MS, value: html });
    return html;
  })();

  inFlight.set(url, request);
  try {
    return await request;
  } finally {
    inFlight.delete(url);
  }
}

export async function fetchCropsapFilterOptions(): Promise<CropsapFilterOptions> {
  const html = await fetchHtml(BASE_URL);
  const filters = parseCropsapFilters(html);
  return {
    ...filters,
    sourceUrl: BASE_URL,
    retrievedAt: new Date().toISOString(),
  };
}

function ageDays(date: string, now: Date): number {
  return Math.floor((Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()) - Date.parse(date + "T00:00:00Z")) / 86_400_000);
}

function findDistrict(filters: CropsapFilterOptions, location: string): CropsapOption | undefined {
  const loc = normalized(location);
  if (!loc) return undefined;
  return filters.districts.find((district) => {
    const name = normalized(district.name);
    return loc === name || loc.startsWith(name + " ") || loc.includes(" " + name + " ");
  });
}

function findCrop(filters: CropsapFilterOptions, crop: string): CropsapOption | undefined {
  const value = normalized(crop);
  if (!value) return undefined;

  const exact = filters.crops.filter((option) => normalized(option.name) === value);
  if (exact.length === 1) return exact[0];

  const aliases: Record<string, string[]> = {
    "soybean": ["soybean", "soya"],
    "cotton": ["cotton"],
    "chickpea": ["gram chickpea bengal gram", "chickpea", "gram", "chana"],
    "bengal gram": ["gram chickpea bengal gram", "bengal gram", "chana"],
    "gram": ["gram chickpea bengal gram", "gram", "chana"],
    "pigeonpea": ["pigeonpea tur", "pigeonpea", "tur", "arhar"],
    "tur": ["pigeonpea tur", "tur", "arhar", "pigeonpea"],
    "rice": ["rice paddy", "rice", "paddy"],
    "paddy": ["rice paddy", "paddy", "rice"],
    "sugarcane": ["sugarcane"],
  };
  const terms = aliases[value] ?? [value];
  const candidates = filters.crops.filter((option) =>
    terms.some((term) => normalized(option.name) === normalized(term) ||
      normalized(option.name).includes(normalized(term)))
  );
  return candidates.length === 1 ? candidates[0] : undefined;
}

export async function buildCropsapContext(input: {
  farmLocation?: string;
  crop?: string;
  districtId?: string | null;
  cropId?: string | null;
  talukaId?: string | null;
  villageId?: string | null;
  page?: number;
  now?: Date;
}): Promise<CropsapContext> {
  const retrievedAt = new Date().toISOString();
  const unavailable = (notice: string, sourceUrl = BASE_URL): CropsapContext => ({
    available: false,
    sourceUrl,
    retrievedAt,
    totalAdvisories: 0,
    advisories: [],
    promptContext: "CROPSAP: no verified public advisory records are available for the selected farm area in this request. Do not infer a pest outbreak.",
    notice,
    staleRecordsExcluded: 0,
  });

  try {
    const filters = await fetchCropsapFilterOptions();
    const chosenDistrict = validId(input.districtId)
      ? filters.districts.find((item) => item.id === validId(input.districtId))
      : findDistrict(filters, input.farmLocation ?? "");
    if (!chosenDistrict) {
      return unavailable("No exact CROPSAP district match was found. Select the correct district or update the farm location.");
    }

    const chosenCrop = validId(input.cropId)
      ? filters.crops.find((item) => item.id === validId(input.cropId))
      : findCrop(filters, input.crop ?? "");
    const query: CropsapQuery = {
      districtId: chosenDistrict.id,
      cropId: chosenCrop?.id,
      talukaId: validId(input.talukaId),
      villageId: validId(input.villageId),
      page: input.page ?? 1,
    };
    const sourceUrl = buildSourceUrl(query);
    const html = await fetchHtml(sourceUrl);
    const parsed = parseCropsapAdvisories(html);
    const now = input.now ?? new Date();
    let staleRecordsExcluded = 0;
    const recent = parsed.advisories.filter((item) => {
      const age = ageDays(item.advisoryDate, now);
      if (age < 0 || age > MAX_AGE_DAYS) {
        staleRecordsExcluded += 1;
        return false;
      }
      return true;
    });

    if (!recent.length) {
      return {
        available: false,
        sourceUrl,
        retrievedAt,
        district: chosenDistrict,
        crop: chosenCrop,
        totalAdvisories: parsed.totalAdvisories,
        advisories: [],
        promptContext: `CROPSAP: no records dated within the last ${MAX_AGE_DAYS} days were returned for ${chosenDistrict.name}. Do not treat old records as current pest pressure.`,
        notice: "No recent CROPSAP advisory was returned for the selected district/crop filter.",
        staleRecordsExcluded,
      };
    }

    const lines = recent.slice(0, 8).map((item) =>
      `- ${item.advisoryDate}: ${item.crop}; ${item.pest}; incidence reported as ${item.incidenceStatus}; ${item.district} district, ${item.taluka} taluka, village ${item.village}.`
    );
    const promptContext = [
      "CROPSAP — PUBLIC DEPARTMENT OF AGRICULTURE PEST-SURVEILLANCE REGISTER:",
      `Location filter: ${chosenDistrict.name}${chosenCrop ? "; crop filter: " + chosenCrop.name : ""}.`,
      ...lines,
      "These are dated surveillance reports from named villages, not a diagnosis of the selected farm. They may represent earlier observations and must be verified by scouting the selected field.",
      "ETL / Near ETL labels are the source's reported incidence categories; do not convert them into a probability, severity score, or confirmed infestation in another village.",
      "The source page contains treatment text and product/dose instructions, but those raw treatment details are intentionally excluded from this AI context. Never reconstruct, repeat, calculate or guess pesticide/fungicide/biological-control products, concentrations, rates, spray intervals or tank mixes from this surveillance feed.",
      "Use the alert to recommend field scouting, symptom confirmation, safe cultural/mechanical/IPM checks and contacting the local KVK or agriculture officer for current crop-stage-specific treatment guidance.",
      "Official source: " + sourceUrl,
    ].join("\n");

    return {
      available: true,
      sourceUrl,
      retrievedAt,
      district: chosenDistrict,
      crop: chosenCrop,
      totalAdvisories: parsed.totalAdvisories,
      advisories: recent,
      promptContext,
      notice: "CROPSAP surveillance reports are dated village observations, not farm-specific diagnoses. Chemical treatment text and dose instructions are not used by SENSOTECH AI.",
      staleRecordsExcluded,
    };
  } catch {
    return unavailable("CROPSAP public advisories are temporarily unavailable. Continue without pest-surveillance evidence; do not invent an alert.");
  }
}
