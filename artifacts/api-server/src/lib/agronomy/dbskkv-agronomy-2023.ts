/**
 * Dr. Balasaheb Sawant Konkan Krishi Vidyapeeth (DBSKKV), Department of Agronomy.
 *
 * Source: Department of Agronomy, College of Agriculture, Dapoli — Research
 * Achievements / Recommendations (official DBSKKV-hosted PDF, 2023 entries).
 *
 * This module indexes only legible 2023 Kharif rice sowing-window tables for
 * the named Konkan districts. The document also contains older 2022/2021/2019
 * material; those records are deliberately not included here.
 *
 * IMPORTANT: These are historical 2023 research references, not current-year
 * crop advisories, notified seed recommendations, or a validated crop package.
 * They must never be presented as current planting instructions. Confirm
 * current seasonal advice, seed identity/availability and district fit with
 * the latest DBSKKV/KVK/agriculture department package before acting.
 */

export type Dbskkv2023FarmInput = {
  crop: string;
  location: string;
  season?: string;
};

export type Dbskkv2023RiceSowingWindow = {
  meteorologicalWeek: string;
  calendarWindow: string;
  earlyVarieties: string[];
  midLateVarieties: string[];
  lateVarieties: string[];
};

export type Dbskkv2023Reference = {
  id: string;
  title: string;
  crop: "Rice";
  district: string;
  kind: "historical-kharif-rice-sowing-reference";
  sourceYear: 2023;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  sowingWindows: Dbskkv2023RiceSowingWindow[];
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type Entry = Dbskkv2023Reference & { districtAliases: string[] };

const SOURCE_URL =
  "https://api.dbskkv.org/v1/file/document/Department%20of%20Agronomy.docx1703572262508.pdf";
const SOURCE_LABEL =
  "DBSKKV Department of Agronomy — Research Recommendations (2023 entries)";
const SOURCE_PAGE = "PDF pages 1–2";
const SOURCE_NOTE =
  "Historical 2023 university research reference only. This is not a 2026–27 or current-season advisory, does not confirm present seed availability or cultivar notification, and must not be used as a present-day sowing instruction. Confirm the current Kharif package and seed identity with DBSKKV/KVK before action.";

const ENTRIES: Entry[] = [
  {
    id: "dbskkv-2023-rice-sindhudurg",
    title: "Kharif rice sowing-window and variety reference for Sindhudurg",
    crop: "Rice",
    district: "Sindhudurg",
    districtAliases: ["sindhudurg"],
    kind: "historical-kharif-rice-sowing-reference",
    sourceYear: 2023,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    sowingWindows: [
      {
        meteorologicalWeek: "23rd meteorological week",
        calendarWindow: "4–10 June",
        earlyVarieties: ["Karjat-3", "Phondaghat-1"],
        midLateVarieties: ["Palghar-1", "Karjat-5", "Karjat-9"],
        lateVarieties: ["Karjat-2"],
      },
    ],
    applicability:
      "The 2023 DBSKKV Agronomy table lists Kharif rice varieties against the 23rd meteorological week for Sindhudurg district. One late-variety name is clipped at the table edge and is deliberately not indexed.",
    matchReason:
      "The supplied crop is rice and the farm location explicitly names Sindhudurg district.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "dbskkv-2023-rice-ratnagiri",
    title: "Kharif rice sowing-window and variety reference for Ratnagiri",
    crop: "Rice",
    district: "Ratnagiri",
    districtAliases: ["ratnagiri"],
    kind: "historical-kharif-rice-sowing-reference",
    sourceYear: 2023,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    sowingWindows: [
      {
        meteorologicalWeek: "23rd meteorological week",
        calendarWindow: "4–10 June",
        earlyVarieties: [],
        midLateVarieties: ["Karjat-5"],
        lateVarieties: [],
      },
      {
        meteorologicalWeek: "24th meteorological week",
        calendarWindow: "11–17 June",
        earlyVarieties: ["Ratnagiri-1"],
        midLateVarieties: [],
        lateVarieties: ["Ratnagiri-3"],
      },
    ],
    applicability:
      "The 2023 DBSKKV Agronomy table lists district-specific rice varieties by meteorological sowing window. The final late-variety text is ambiguous in the accessible PDF and is deliberately omitted.",
    matchReason:
      "The supplied crop is rice and the farm location explicitly names Ratnagiri district.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "dbskkv-2023-rice-palghar",
    title: "Kharif rice sowing-window and variety reference for Palghar",
    crop: "Rice",
    district: "Palghar",
    districtAliases: ["palghar"],
    kind: "historical-kharif-rice-sowing-reference",
    sourceYear: 2023,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    sowingWindows: [
      {
        meteorologicalWeek: "23rd meteorological week",
        calendarWindow: "4–10 June",
        earlyVarieties: [],
        midLateVarieties: [
          "Ratnagiri-6",
          "Ratnagiri-7",
          "Karjat-5",
          "Karjat-9",
        ],
        lateVarieties: ["Ratnagiri-8"],
      },
      {
        meteorologicalWeek: "24th meteorological week",
        calendarWindow: "11–17 June",
        earlyVarieties: ["Karjat-7", "Karjat-3", "Phondaghat-1"],
        midLateVarieties: [],
        lateVarieties: [],
      },
    ],
    applicability:
      "The 2023 DBSKKV Agronomy table lists Kharif rice varieties by sowing window for Palghar district.",
    matchReason:
      "The supplied crop is rice and the farm location explicitly names Palghar district.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "dbskkv-2023-rice-raigad",
    title: "Kharif rice sowing-window and variety reference for Raigad",
    crop: "Rice",
    district: "Raigad",
    districtAliases: ["raigad"],
    kind: "historical-kharif-rice-sowing-reference",
    sourceYear: 2023,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    sowingWindows: [
      {
        meteorologicalWeek: "23rd meteorological week",
        calendarWindow: "4–10 June",
        earlyVarieties: [],
        midLateVarieties: [
          "Ratnagiri-6",
          "Ratnagiri-7",
          "Karjat-5",
          "Karjat-9",
        ],
        lateVarieties: ["Ratnagiri-8"],
      },
      {
        meteorologicalWeek: "24th meteorological week",
        calendarWindow: "11–17 June",
        earlyVarieties: ["Karjat-7", "Karjat-3", "Phondaghat-1"],
        midLateVarieties: [],
        lateVarieties: [],
      },
    ],
    applicability:
      "The 2023 DBSKKV Agronomy table lists Kharif rice varieties by sowing window for Raigad district.",
    matchReason:
      "The supplied crop is rice and the farm location explicitly names Raigad district.",
    verificationStatus: SOURCE_NOTE,
  },
];

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9\u0900-\u097f]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function containsWholeToken(value: string, token: string): boolean {
  return (" " + normalize(value) + " ").includes(" " + normalize(token) + " ");
}

function matchesRice(value: string): boolean {
  const normalized = normalize(value);
  return ["rice", "paddy", "dhan", "bhath", "भात", "धान", "तांदूळ"].some((alias) =>
    containsWholeToken(normalized, alias),
  );
}

function isKharifOrUnspecified(season: string | undefined): boolean {
  const normalized = normalize(season ?? "");
  if (!normalized || ["not specified", "not sure", "unknown", "unspecified"].includes(normalized)) {
    return true;
  }
  return ["kharif", "monsoon", " खरीप ", "खरीप"].some((alias) =>
    normalized.includes(alias.trim()),
  );
}

export function buildDbskkvAgronomy2023Context(input: Dbskkv2023FarmInput): {
  promptContext: string;
  matchedRecommendations: Dbskkv2023Reference[];
} {
  const crop = normalize(input.crop);
  const location = normalize(input.location);
  const matched = matchesRice(crop) && !!location && isKharifOrUnspecified(input.season)
    ? ENTRIES.filter((entry) =>
        entry.districtAliases.some((district) => containsWholeToken(location, district)),
      )
    : [];

  const matchedRecommendations = matched.map((entry) => ({
    id: entry.id,
    title: entry.title,
    crop: entry.crop,
    district: entry.district,
    kind: entry.kind,
    sourceYear: entry.sourceYear,
    sourceLabel: entry.sourceLabel,
    sourceUrl: entry.sourceUrl,
    sourcePage: entry.sourcePage,
    sowingWindows: entry.sowingWindows.map((window) => ({
      meteorologicalWeek: window.meteorologicalWeek,
      calendarWindow: window.calendarWindow,
      earlyVarieties: [...window.earlyVarieties],
      midLateVarieties: [...window.midLateVarieties],
      lateVarieties: [...window.lateVarieties],
    })),
    applicability: entry.applicability,
    matchReason: entry.matchReason,
    verificationStatus: entry.verificationStatus,
  }));

  if (!matched.length) {
    return {
      promptContext:
        "DBSKKV Agronomy 2023 check: no historical Konkan Kharif rice sowing reference matched the supplied crop, district and season. Do not generalize DBSKKV Konkan references to Vidarbha, Marathwada or other districts.",
      matchedRecommendations,
    };
  }

  return {
    promptContext: [
      "DBSKKV AGRONOMY — HISTORICAL 2023 KONKAN KHARIF RICE REFERENCES:",
      ...matched.map((entry) => [
        "- " + entry.title,
        ...entry.sowingWindows.map((window) =>
          "  • " + window.meteorologicalWeek + " (" + window.calendarWindow + "): " +
          "early varieties [" + (window.earlyVarieties.join(", ") || "not listed") + "]; " +
          "mid-late varieties [" + (window.midLateVarieties.join(", ") || "not listed") + "]; " +
          "late varieties [" + (window.lateVarieties.join(", ") || "not listed") + "].",
        ),
        "  Applicability: " + entry.applicability,
        "  Source: " + entry.sourceUrl + " (" + entry.sourcePage + ")",
      ].join("\n")),
      SOURCE_NOTE,
      "CRITICAL USE RULE: These records are historical 2023 research references. Never tell a farmer to sow now based on these past calendar dates, never call the named varieties current or notified, and never treat this as proof of seed availability. Use only as historical source context and direct the farmer to verify the current season package with DBSKKV/KVK.",
      "These records do not contain pest surveillance, soil-test values, fertilizer doses or pesticide prescriptions. Do not derive any of those from this source.",
    ].join("\n\n"),
    matchedRecommendations,
  };
}

export const DBSKKV_AGRONOMY_2023_SOURCE_URL = SOURCE_URL;
export const DBSKKV_AGRONOMY_2023_INDEXED_DISTRICT_COUNT = ENTRIES.length;
