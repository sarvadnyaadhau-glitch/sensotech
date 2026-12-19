/**
 * HORTSAP historical pest-surveillance reference for Maharashtra.
 *
 * Source: ICAR-NRIIPM Annual Report 2025, HORTSAP section and crop-wise tables.
 * The public 2026-27 portal is a login/CAPTCHA workflow; no authenticated
 * records or undocumented endpoints are scraped by this module.
 *
 * This module exposes only source-reported crop coverage counts and explicitly
 * described 2025 district-level ETL observations. It is not a live feed.
 */

export const HORTSAP_ANNUAL_REPORT_2025_URL =
  "https://nriipm.res.in/NCIPMPDFs/AnnualReport/AnnualReportH-2025.pdf";
export const HORTSAP_CURRENT_PORTAL_URL =
  "https://nriipm.res.in/Horticulture/Default.aspx";
export const HORTSAP_REPORT_YEAR = 2025 as const;

export type HortsapCropCoverage = {
  crop: string;
  areaHa: number;
  districts: number;
  talukas: number;
  villages: number;
  pestScoutEntries: number;
  pestMonitorEntries: number;
  advisoriesIssued: number;
};

export type HortsapHistoricalObservation = {
  id: string;
  crop: string;
  pest: string;
  district: string;
  etCrossedVillages: number;
  reportingWindow: string | null;
};

export type HortsapHistoricalSource = {
  available: boolean;
  reportYear: 2025;
  crop: string | null;
  district: string | null;
  annualReportUrl: string;
  currentPortalUrl: string;
  cropCoverage: HortsapCropCoverage | null;
  matchedObservations: HortsapHistoricalObservation[];
  notice: string;
};

export type HortsapHistoricalContext = {
  source: HortsapHistoricalSource;
  promptContext: string;
};

export const HORTSAP_CROP_COVERAGE: HortsapCropCoverage[] = [
  { crop: "Mango", areaHa: 137466, districts: 11, talukas: 48, villages: 887, pestScoutEntries: 47611, pestMonitorEntries: 141, advisoriesIssued: 0 },
  { crop: "Sapota", areaHa: 2935, districts: 1, talukas: 1, villages: 38, pestScoutEntries: 3770, pestMonitorEntries: 19, advisoriesIssued: 252 },
  { crop: "Pomegranate", areaHa: 86798, districts: 9, talukas: 32, villages: 1102, pestScoutEntries: 101583, pestMonitorEntries: 3085, advisoriesIssued: 0 },
  { crop: "Nagpur mandarin", areaHa: 136629, districts: 10, talukas: 32, villages: 691, pestScoutEntries: 79943, pestMonitorEntries: 1255, advisoriesIssued: 0 },
  { crop: "Sweet orange", areaHa: 73280, districts: 7, talukas: 21, villages: 291, pestScoutEntries: 34707, pestMonitorEntries: 917, advisoriesIssued: 0 },
  { crop: "Banana", areaHa: 104947, districts: 11, talukas: 27, villages: 458, pestScoutEntries: 101898, pestMonitorEntries: 2928, advisoriesIssued: 0 },
  { crop: "Cashewnut", areaHa: 202204, districts: 5, talukas: 24, villages: 557, pestScoutEntries: 18775, pestMonitorEntries: 12, advisoriesIssued: 72 },
  { crop: "Okra", areaHa: 2076, districts: 3, talukas: 4, villages: 72, pestScoutEntries: 1531, pestMonitorEntries: 0, advisoriesIssued: 16 },
  { crop: "Tomato", areaHa: 30454, districts: 7, talukas: 27, villages: 149, pestScoutEntries: 48319, pestMonitorEntries: 1658, advisoriesIssued: 0 },
];

export const HORTSAP_HISTORICAL_OBSERVATIONS: HortsapHistoricalObservation[] = [
  { id: "hortsap-2025-banana-leaf-spot-akola", crop: "Banana", pest: "Leaf spot", district: "Akola", etCrossedVillages: 12, reportingWindow: "27th Standard Meteorological Week (peak reported in 2025)" },

  { id: "hortsap-2025-pomegranate-bacterial-blight-ahilyanagar", crop: "Pomegranate", pest: "Bacterial blight", district: "Ahilyanagar", etCrossedVillages: 11, reportingWindow: null },
  { id: "hortsap-2025-pomegranate-bacterial-blight-nashik", crop: "Pomegranate", pest: "Bacterial blight", district: "Nashik", etCrossedVillages: 3, reportingWindow: null },
  { id: "hortsap-2025-pomegranate-bacterial-blight-pune", crop: "Pomegranate", pest: "Bacterial blight", district: "Pune", etCrossedVillages: 3, reportingWindow: null },
  { id: "hortsap-2025-pomegranate-bacterial-blight-solapur", crop: "Pomegranate", pest: "Bacterial blight", district: "Solapur", etCrossedVillages: 8, reportingWindow: null },
  { id: "hortsap-2025-pomegranate-thrips-ahilyanagar", crop: "Pomegranate", pest: "Thrips", district: "Ahilyanagar", etCrossedVillages: 8, reportingWindow: null },
  { id: "hortsap-2025-pomegranate-thrips-pune", crop: "Pomegranate", pest: "Thrips", district: "Pune", etCrossedVillages: 3, reportingWindow: null },

  { id: "hortsap-2025-mandarin-mite-amravati", crop: "Nagpur mandarin", pest: "Mite", district: "Amravati", etCrossedVillages: 21, reportingWindow: null },
  { id: "hortsap-2025-mandarin-mite-wardha", crop: "Nagpur mandarin", pest: "Mite", district: "Wardha", etCrossedVillages: 16, reportingWindow: null },
  { id: "hortsap-2025-mandarin-leaf-miner-amravati", crop: "Nagpur mandarin", pest: "Leaf miner", district: "Amravati", etCrossedVillages: 11, reportingWindow: null },
  { id: "hortsap-2025-mandarin-leaf-miner-nagpur", crop: "Nagpur mandarin", pest: "Leaf miner", district: "Nagpur", etCrossedVillages: 2, reportingWindow: null },
  { id: "hortsap-2025-mandarin-bark-eating-amravati", crop: "Nagpur mandarin", pest: "Bark eating caterpillar", district: "Amravati", etCrossedVillages: 2, reportingWindow: null },
  { id: "hortsap-2025-mandarin-bark-eating-nagpur", crop: "Nagpur mandarin", pest: "Bark eating caterpillar", district: "Nagpur", etCrossedVillages: 4, reportingWindow: null },
  { id: "hortsap-2025-mandarin-phytophthora-nagpur", crop: "Nagpur mandarin", pest: "Phytophthora", district: "Nagpur", etCrossedVillages: 15, reportingWindow: "Standard Meteorological Weeks 31–37" },

  { id: "hortsap-2025-sweet-orange-mite-jalna", crop: "Sweet orange", pest: "Mite", district: "Jalna", etCrossedVillages: 19, reportingWindow: null },
  { id: "hortsap-2025-sweet-orange-mite-amravati", crop: "Sweet orange", pest: "Mite", district: "Amravati", etCrossedVillages: 9, reportingWindow: null },
  { id: "hortsap-2025-sweet-orange-mite-sambhajinagar", crop: "Sweet orange", pest: "Mite", district: "Sambhajinagar", etCrossedVillages: 6, reportingWindow: null },

  { id: "hortsap-2025-tomato-fruit-borer-ahilyanagar", crop: "Tomato", pest: "Fruit borer", district: "Ahilyanagar", etCrossedVillages: 20, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-sambhajinagar", crop: "Tomato", pest: "Fruit borer", district: "Sambhajinagar", etCrossedVillages: 6, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-latur", crop: "Tomato", pest: "Fruit borer", district: "Latur", etCrossedVillages: 20, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-nagpur", crop: "Tomato", pest: "Fruit borer", district: "Nagpur", etCrossedVillages: 4, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-nashik", crop: "Tomato", pest: "Fruit borer", district: "Nashik", etCrossedVillages: 20, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-pune", crop: "Tomato", pest: "Fruit borer", district: "Pune", etCrossedVillages: 44, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-sangli", crop: "Tomato", pest: "Fruit borer", district: "Sangli", etCrossedVillages: 3, reportingWindow: null },
  { id: "hortsap-2025-tomato-fruit-borer-solapur", crop: "Tomato", pest: "Fruit borer", district: "Solapur", etCrossedVillages: 22, reportingWindow: null },

  { id: "hortsap-2025-sapota-phytophthora-palghar", crop: "Sapota", pest: "Phytophthora", district: "Palghar", etCrossedVillages: 33, reportingWindow: null },
  { id: "hortsap-2025-sapota-bud-borer-palghar", crop: "Sapota", pest: "Bud borer", district: "Palghar", etCrossedVillages: 4, reportingWindow: "Standard Meteorological Weeks 25–34" },
];

const CROP_ALIASES: Record<string, string[]> = {
  "Mango": ["mango", "आम"],
  "Sapota": ["sapota", "chikoo", "chiku", "चीकू"],
  "Pomegranate": ["pomegranate", "anar", "अनार"],
  "Nagpur mandarin": ["nagpur mandarin", "mandarin", "santra", "संतरा"],
  "Sweet orange": ["sweet orange", "mosambi", "मोसंबी"],
  "Banana": ["banana", "kela", "केला"],
  "Cashewnut": ["cashewnut", "cashew nut", "cashew", "kaju", "काजू"],
  "Okra": ["okra", "bhendi", "bhindi", "भेंडी", "भिंडी"],
  "Tomato": ["tomato", "tamatar", "टमाटर"],
};

const DISTRICT_ALIASES: Record<string, string[]> = {
  "Ahilyanagar": ["ahilyanagar", "ahmednagar"],
  "Amravati": ["amravati"],
  "Akola": ["akola"],
  "Jalna": ["jalna"],
  "Latur": ["latur"],
  "Nagpur": ["nagpur"],
  "Nashik": ["nashik", "nasik"],
  "Palghar": ["palghar"],
  "Pune": ["pune"],
  "Sambhajinagar": ["sambhajinagar", "chhatrapati sambhajinagar", "aurangabad"],
  "Sangli": ["sangli"],
  "Solapur": ["solapur"],
  "Wardha": ["wardha"],
  "Nanded": ["nanded"],
};

function normalize(value: string): string {
  return value.toLowerCase().replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim().replace(/\s+/g, " ");
}

function findCrop(input: string): HortsapCropCoverage | null {
  const value = normalize(input);
  if (!value) return null;
  const padded = " " + value + " ";
  const matches = HORTSAP_CROP_COVERAGE.filter((item) => {
    const aliases = [item.crop, ...(CROP_ALIASES[item.crop] ?? [])].map(normalize);
    return aliases.some((alias) => padded.includes(" " + alias + " "));
  });
  return matches.length === 1 ? matches[0] : null;
}

function findDistrict(input: string): string | null {
  const value = normalize(input);
  if (!value) return null;
  const padded = " " + value + " ";
  const matches = Object.entries(DISTRICT_ALIASES)
    .filter(([, aliases]) => aliases.some((alias) => padded.includes(" " + normalize(alias) + " ")))
    .map(([district]) => district);
  return matches.length === 1 ? matches[0] : null;
}

function isMaharashtraLocation(input: string, district: string | null): boolean {
  const value = normalize(input);
  return Boolean(district) || value === "maharashtra" || value.endsWith(" maharashtra") || value.includes(" maharashtra ");
}

export function buildHortsapHistoricalContext(input: {
  crop?: string;
  location?: string;
}): HortsapHistoricalContext {
  const cropCoverage = findCrop(input.crop ?? "");
  const district = findDistrict(input.location ?? "");
  const withinMaharashtra = isMaharashtraLocation(input.location ?? "", district);
  const crop = cropCoverage?.crop ?? null;
  const matchedObservations = crop && district
    ? HORTSAP_HISTORICAL_OBSERVATIONS.filter((item) =>
        item.crop === crop && item.district === district
      )
    : [];

  const notice =
    "Historical ICAR-NRIIPM HORTSAP reference year 2025 only. It is not a live advisory, today's pest alert, an individual farm diagnosis, or proof that the pest is present or absent now. Verify current conditions by field scouting and the latest local agriculture advisory.";

  if (!cropCoverage || !withinMaharashtra) {
    return {
      source: {
        available: false,
        reportYear: HORTSAP_REPORT_YEAR,
        crop,
        district,
        annualReportUrl: HORTSAP_ANNUAL_REPORT_2025_URL,
        currentPortalUrl: HORTSAP_CURRENT_PORTAL_URL,
        cropCoverage: null,
        matchedObservations: [],
        notice: !cropCoverage
          ? "No unambiguous HORTSAP crop match was found; no crop-specific historical record is supplied."
          : "HORTSAP crop reference is limited to Maharashtra; the selected farm location was not identified as Maharashtra.",
      },
      promptContext: "HORTSAP: no crop-and-location-matched historical context is available. Do not infer current pest presence or absence.",
    };
  }

  const lines = matchedObservations.map((item) =>
    "- 2025 report: " + item.pest + " crossed ETL in " + item.etCrossedVillages +
    " villages of " + item.district +
    (item.reportingWindow ? " (" + item.reportingWindow + ")" : "") + "."
  );

  const locationDescription = district
    ? "Profile location district: " + district + ". This is profile text, not verified field GPS."
    : "A Maharashtra location was supplied, but no unambiguous district could be resolved.";
  const observationDescription = lines.length
    ? lines.join("\n")
    : "No crop-and-district-specific ETL observation for this combination is listed in the extracted 2025 report narrative. This is not evidence that the pest was absent.";

  const promptContext = [
    "HORTSAP — ICAR-NRIIPM HISTORICAL PEST-SURVEILLANCE REFERENCE:",
    "Reference year: 2025; selected crop: " + crop + ".",
    locationDescription,
    "Published crop coverage in the 2025 report: " + cropCoverage.areaHa.toLocaleString("en-IN") +
      " ha; " + cropCoverage.districts + " districts; " + cropCoverage.talukas +
      " talukas; " + cropCoverage.villages + " villages.",
    "Annual Table 7 crop-wise source counts: " + cropCoverage.pestScoutEntries.toLocaleString("en-IN") +
      " pest-scout entries, " + cropCoverage.pestMonitorEntries.toLocaleString("en-IN") +
      " pest-monitor entries, " + cropCoverage.advisoriesIssued.toLocaleString("en-IN") +
      " advisories issued. These are historical programme metrics, not farmer/farm observations.",
    observationDescription,
    "All pest and ETL observations above are historical district/village aggregates reported for 2025. They are not today's outbreak status, not a diagnosis of the selected farm, and not a probability or severity score.",
    "Never say the pest is currently present or absent in this field. Never convert village counts into farm-level risk percentages. Never prescribe pesticide, fungicide, biological-control products, doses, concentrations, tank mixes, or spray schedules from this historical report.",
    "Use this source only to explain historical surveillance context and to suggest fresh field scouting. Current advice must rely on current CROPSAP/HORTSAP/IMD or local KVK/university sources and direct field verification.",
    "The report's narrative aggregate and Table 7 totals do not reconcile; no statewide aggregate count is included. Detailed Table 6 crop areas sum to 776,789 ha while the printed report total is 776,790 ha; use only the individual source-reported crop rows.",
    "The 2026-27 HORTSAP portal is linked separately; access to its advisory form is not evidence of a public live feed. Do not claim current HORTSAP data were retrieved.",
    "Annual report: " + HORTSAP_ANNUAL_REPORT_2025_URL,
    "Current project portal: " + HORTSAP_CURRENT_PORTAL_URL,
  ].join("\n");

  return {
    source: {
      available: true,
      reportYear: HORTSAP_REPORT_YEAR,
      crop,
      district,
      annualReportUrl: HORTSAP_ANNUAL_REPORT_2025_URL,
      currentPortalUrl: HORTSAP_CURRENT_PORTAL_URL,
      cropCoverage,
      matchedObservations,
      notice,
    },
    promptContext,
  };
}

export function validateHortsapHistoricalData(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  const cropNames = HORTSAP_CROP_COVERAGE.map((item) => item.crop);
  if (new Set(cropNames).size !== HORTSAP_CROP_COVERAGE.length) {
    errors.push("HORTSAP crop coverage names must be unique.");
  }
  if (new Set(HORTSAP_HISTORICAL_OBSERVATIONS.map((item) => item.id)).size !== HORTSAP_HISTORICAL_OBSERVATIONS.length) {
    errors.push("HORTSAP historical observation IDs must be unique.");
  }
  for (const item of HORTSAP_CROP_COVERAGE) {
    if ([item.areaHa, item.districts, item.talukas, item.villages, item.pestScoutEntries, item.pestMonitorEntries, item.advisoriesIssued]
      .some((value) => !Number.isInteger(value) || value < 0)) {
      errors.push("HORTSAP crop coverage values must be non-negative integers: " + item.crop);
    }
  }
  for (const item of HORTSAP_HISTORICAL_OBSERVATIONS) {
    if (!cropNames.includes(item.crop) || !DISTRICT_ALIASES[item.district]) {
      errors.push("HORTSAP observation has an unknown crop or district: " + item.id);
    }
    if (!Number.isInteger(item.etCrossedVillages) || item.etCrossedVillages < 1) {
      errors.push("HORTSAP ETL village count must be a positive integer: " + item.id);
    }
  }
  const cropAreaTotal = HORTSAP_CROP_COVERAGE.reduce((sum, item) => sum + item.areaHa, 0);
  if (cropAreaTotal !== 776789) {
    errors.push("HORTSAP crop-wise areas do not match the inspected detailed table sum of 776,789 ha.");
  }
  return { valid: errors.length === 0, errors };
}
