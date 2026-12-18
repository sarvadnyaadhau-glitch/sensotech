/**
 * PoCRA / NBSS village-level soil reference integration.
 *
 * Official PoCRA GIS dashboard: https://gis.mahapocra.gov.in/
 * Official advisory page: https://gis.mahapocra.gov.in/html/soil-services/nbss-soil-advisory.html
 *
 * The public endpoint returns village-wide min/max ranges, not plot-specific tests.
 * Never use these ranges alone for deficiency diagnosis or fertilizer dosing.
 */

export type PocraDistrict = {
  dtncode: number;
  dtname: string;
  is_pocra: number;
};

export type PocraTaluka = {
  thncode: number;
  thname: string;
  dtncode: number;
};

export type PocraVillage = {
  vincode: number;
  vlname: string;
  thncode: number;
  dtncode: number;
};

export type PocraSoilParameter = {
  id: number;
  parameter: string;
  min: number;
  max: number;
  unit: string;
};

export type PocraVillageSelection = {
  districtCode: string;
  talukaCode: string;
  villageCode: string;
};

export type PocraVillageSoilContext = {
  available: boolean;
  district?: { code: number; name: string };
  taluka?: { code: number; name: string };
  village?: { code: number; name: string };
  parameters: PocraSoilParameter[];
  sourceUrl: string;
  dataDate: null;
  promptContext: string;
  notice: string;
};

const API_BASE = "https://gis.mahapocra.gov.in/webservices";
export const POCRA_SOIL_SOURCE_URL =
  "https://gis.mahapocra.gov.in/html/soil-services/nbss-soil-advisory.html";
const CACHE_TTL_MS = 15 * 60 * 1000;
const REQUEST_TIMEOUT_MS = 8000;

const cache = new Map<string, { expiresAt: number; value: unknown }>();
const inFlight = new Map<string, Promise<unknown>>();

function numericCode(value: unknown): number | null {
  const text = typeof value === "number" ? String(value) : typeof value === "string" ? value.trim() : "";
  if (!/^\d{3,8}$/.test(text)) return null;
  const parsed = Number(text);
  return Number.isSafeInteger(parsed) ? parsed : null;
}

async function getJson<T>(path: string): Promise<T> {
  const cached = cache.get(path);
  if (cached && cached.expiresAt > Date.now()) return cached.value as T;

  const pending = inFlight.get(path);
  if (pending) return (await pending) as T;

  const request = (async () => {
    const response = await fetch(API_BASE + path, {
      method: "GET",
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
    if (!response.ok) throw new Error(`PoCRA request failed: HTTP ${response.status}`);
    const payload: unknown = await response.json();
    if (!payload || typeof payload !== "object" || !("data" in payload) || !Array.isArray((payload as { data?: unknown }).data)) {
      throw new Error("PoCRA returned an unexpected data shape.");
    }
    cache.set(path, { expiresAt: Date.now() + CACHE_TTL_MS, value: payload });
    return payload as T;
  })();

  inFlight.set(path, request);
  try {
    return (await request) as T;
  } finally {
    inFlight.delete(path);
  }
}

type DataEnvelope<T> = { data: T[]; status?: number; response?: string };

export async function fetchPocraDistricts(): Promise<PocraDistrict[]> {
  const response = await getJson<DataEnvelope<Record<string, unknown>>>("/get_districts");
  return response.data.flatMap((row) => {
    const code = numericCode(row.dtncode);
    const name = typeof row.dtname === "string" ? row.dtname.trim() : "";
    if (!code || !name) return [];
    return [{ dtncode: code, dtname: name, is_pocra: Number(row.is_pocra) === 1 ? 1 : 0 }];
  });
}

export async function fetchPocraTalukas(districtCodeInput: unknown): Promise<PocraTaluka[]> {
  const districtCode = numericCode(districtCodeInput);
  if (!districtCode) throw new Error("A valid district code is required.");
  const response = await getJson<DataEnvelope<Record<string, unknown>>>(
    `/get_talukas?dtncode=${districtCode}`,
  );
  return response.data.flatMap((row) => {
    const code = numericCode(row.thncode);
    const parent = numericCode(row.dtncode);
    const name = typeof row.thname === "string" ? row.thname.trim() : "";
    if (!code || parent !== districtCode || !name) return [];
    return [{ thncode: code, thname: name, dtncode: parent }];
  });
}

export async function fetchPocraVillages(talukaCodeInput: unknown): Promise<PocraVillage[]> {
  const talukaCode = numericCode(talukaCodeInput);
  if (!talukaCode) throw new Error("A valid taluka code is required.");
  const response = await getJson<DataEnvelope<Record<string, unknown>>>(
    `/get_villages?thncode=${talukaCode}`,
  );
  return response.data.flatMap((row) => {
    const code = numericCode(row.vincode);
    const parent = numericCode(row.thncode);
    const districtCode = numericCode(row.dtncode);
    const name = typeof row.vlname === "string" ? row.vlname.trim() : "";
    if (!code || parent !== talukaCode || !districtCode || !name) return [];
    return [{ vincode: code, vlname: name, thncode: parent, dtncode: districtCode }];
  });
}

async function fetchPocraVillageParameters(villageCode: number): Promise<PocraSoilParameter[]> {
  const response = await getJson<DataEnvelope<Record<string, unknown>>>(
    `/fetch_vill_other_soil_parameters?vincode=${villageCode}`,
  );
  return response.data.flatMap((row) => {
    const id = Number(row.id);
    const parameter = typeof row.parameter === "string" ? row.parameter.trim() : "";
    const unit = typeof row.unit === "string" ? row.unit.trim() : "";
    const min = Number(row.min);
    const max = Number(row.max);
    if (!Number.isSafeInteger(id) || id < 1 || !parameter || !unit || !Number.isFinite(min) || !Number.isFinite(max) || max < min) return [];
    return [{ id, parameter, min, max, unit }];
  });
}

const NO_SELECTION_NOTICE =
  "PoCRA village-level soil ranges are optional regional context. Select the exact district, taluka and village to retrieve them.";

export async function buildPocraVillageSoilContext(
  selection?: PocraVillageSelection | null,
): Promise<PocraVillageSoilContext> {
  const empty = (notice = NO_SELECTION_NOTICE): PocraVillageSoilContext => ({
    available: false,
    parameters: [],
    sourceUrl: POCRA_SOIL_SOURCE_URL,
    dataDate: null,
    promptContext: "PoCRA NBSS village soil reference: no exact village was selected. Do not infer village soil values from the farm's free-text location.",
    notice,
  });

  if (!selection) return empty();
  const districtCode = numericCode(selection.districtCode);
  const talukaCode = numericCode(selection.talukaCode);
  const villageCode = numericCode(selection.villageCode);
  if (!districtCode || !talukaCode || !villageCode) return empty();

  try {
    const districts = await fetchPocraDistricts();
    const district = districts.find((item) => item.dtncode === districtCode);
    if (!district) return empty("The selected district code is not present in PoCRA's current Maharashtra district list.");

    const talukas = await fetchPocraTalukas(districtCode);
    const taluka = talukas.find((item) => item.thncode === talukaCode && item.dtncode === districtCode);
    if (!taluka) return empty("The selected taluka does not belong to the selected district.");

    const villages = await fetchPocraVillages(talukaCode);
    const village = villages.find((item) =>
      item.vincode === villageCode && item.thncode === talukaCode && item.dtncode === districtCode
    );
    if (!village) return empty("The selected village does not belong to the selected taluka and district.");

    const parameters = await fetchPocraVillageParameters(villageCode);
    if (!parameters.length) {
      return {
        available: false,
        district: { code: district.dtncode, name: district.dtname },
        taluka: { code: taluka.thncode, name: taluka.thname },
        village: { code: village.vincode, name: village.vlname },
        parameters: [],
        sourceUrl: POCRA_SOIL_SOURCE_URL,
        dataDate: null,
        promptContext: "PoCRA NBSS did not return village soil parameter ranges for the exact selected village. Do not substitute another village, district averages or guessed values.",
        notice: "No PoCRA soil parameter ranges were returned for this village.",
      };
    }

    const lines = parameters.map((item) =>
      `- ${item.parameter}: ${item.min} to ${item.max} ${item.unit} (unit reproduced exactly as supplied by PoCRA)`
    );
    const promptContext = [
      "POCRA / NBSS VILLAGE-SCALE SOIL REFERENCE (NOT A FARM-SPECIFIC SOIL TEST):",
      `Selected administrative area: ${village.vlname}, ${taluka.thname}, ${district.dtname}, Maharashtra.`,
      ...lines,
      "The source supplies village-wide minimum/maximum ranges, not the selected farm's measured result. The endpoint does not expose the survey/observation date in this response.",
      "Use this only as low-confidence regional background. Never assert that these ranges are the farm's own values, never overrule a lab soil test or calibrated sensor, never diagnose deficiency from these ranges, and never calculate fertilizer, amendment or irrigation doses from them.",
      "The unit labels are copied from the source as-is and have not been independently validated.",
      "Source: " + POCRA_SOIL_SOURCE_URL,
    ].join("\n");

    return {
      available: true,
      district: { code: district.dtncode, name: district.dtname },
      taluka: { code: taluka.thncode, name: taluka.thname },
      village: { code: village.vincode, name: village.vlname },
      parameters,
      sourceUrl: POCRA_SOIL_SOURCE_URL,
      dataDate: null,
      promptContext,
      notice: "Village-wide NBSS ranges only; not plot-specific, not a fresh soil test, and not suitable for fertilizer-dose calculation.",
    };
  } catch {
    return empty("PoCRA soil reference is temporarily unavailable. Continue without it; do not substitute guessed values.");
  }
}
