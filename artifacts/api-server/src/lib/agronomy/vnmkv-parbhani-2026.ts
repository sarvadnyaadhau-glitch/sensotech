/**
 * VNMKV Parbhani — 2026 variety-release references.
 *
 * Official source:
 * https://www.vnmkv.ac.in/static/documents/quicklinks/VNMKV_Profile_2026.pdf
 * Official research-recommendation index:
 * https://www.vnmkv.ac.in/research_ResearchRecommendation.php
 *
 * VNMKV's 2026 profile says 41 technology recommendations were approved at
 * Joint AGRESCO 2026, including five crop varieties and four implements. The
 * profile names the five varieties but does not publish their detailed crop
 * packages, release-zone conditions, or seed availability on that page.
 *
 * The official public Research Recommendation page currently lists detailed
 * PDF links only through 2021. This module therefore indexes ONLY the five
 * named 2026 variety-release references; it does not invent the other 36
 * recommendations or treat a variety name as a crop-suitability prescription.
 */

export type Vnmkv2026FarmInput = {
  crop: string;
  location: string;
};

export type Vnmkv2026Reference = {
  id: string;
  title: string;
  crop: string;
  kind: "variety-release-reference";
  approvalMeeting: "54th Joint AGRESCO 2026";
  approvalYear: 2026;
  sourceLabel: string;
  sourceUrl: string;
  sourcePage: string;
  applicability: string;
  matchReason: string;
  verificationStatus: string;
};

type Vnmkv2026Entry = Vnmkv2026Reference & {
  cropAliases: string[];
};

const SOURCE_URL = "https://www.vnmkv.ac.in/static/documents/quicklinks/VNMKV_Profile_2026.pdf";
const SOURCE_LABEL = "VNMKV Profile 2026 — 54th Joint AGRESCO variety releases";
const SOURCE_PAGE = "VNMKV Profile /21";
const SOURCE_NOTE =
  "Official VNMKV Profile 2026 names these varieties among five varieties approved at 54th Joint AGRESCO 2026. The accessible profile does not specify notified zone, season, agronomic package, seed availability or local performance. Treat this as a variety-release reference only; confirm current notification, seed tag and VNMKV/KVK package before selection.";

const MARATHWADA_DISTRICTS = [
  "chhatrapati sambhajinagar",
  "sambhajinagar",
  "aurangabad",
  "beed",
  "hingoli",
  "jalna",
  "latur",
  "nanded",
  "osmanabad",
  "dharashiv",
  "parbhani",
];

const ENTRIES: Vnmkv2026Entry[] = [
  {
    id: "vnmkv-2026-soybean-maus-791",
    title: "Soybean variety MAUS 791",
    crop: "Soybean",
    cropAliases: ["soybean", "soyabean", "soya", "maus 791", "मास ७९१", "सोयाबीन"],
    kind: "variety-release-reference",
    approvalMeeting: "54th Joint AGRESCO 2026",
    approvalYear: 2026,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    applicability:
      "VNMKV's 2026 profile names MAUS 791 soybean among five varieties approved at the 54th Joint AGRESCO 2026. The accessible profile does not state the notified zone, season or agronomic package.",
    matchReason:
      "The crop is soybean and the farm location is within VNMKV's Marathwada jurisdiction.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "vnmkv-2026-mango-rajkesar",
    title: "Mango variety Rajkesar",
    crop: "Mango",
    cropAliases: ["mango", "aam", "amba", "rajkesar", "राजकेसर", "आंबा", "आम"],
    kind: "variety-release-reference",
    approvalMeeting: "54th Joint AGRESCO 2026",
    approvalYear: 2026,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    applicability:
      "VNMKV's 2026 profile names Rajkesar mango among five varieties approved at the 54th Joint AGRESCO 2026. The accessible profile does not state the notified zone, season or agronomic package.",
    matchReason:
      "The crop is mango and the farm location is within VNMKV's Marathwada jurisdiction.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "vnmkv-2026-muskmelon-parbhani",
    title: "Parbhani Muskmelon variety",
    crop: "Muskmelon",
    cropAliases: ["muskmelon", "musk melon", "kharbuja", "kharbooja", "खरबूज"],
    kind: "variety-release-reference",
    approvalMeeting: "54th Joint AGRESCO 2026",
    approvalYear: 2026,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    applicability:
      "VNMKV's 2026 profile names Parbhani Muskmelon among five varieties approved at the 54th Joint AGRESCO 2026. The accessible profile does not state the notified zone, season or agronomic package.",
    matchReason:
      "The crop is muskmelon and the farm location is within VNMKV's Marathwada jurisdiction.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "vnmkv-2026-bottle-gourd-parbhani",
    title: "Parbhani Bottle Gourd variety",
    crop: "Bottle Gourd",
    cropAliases: ["bottle gourd", "dudhi", "lauki", "ghiya", "दुधी", "लौकी", "दुधी भोपळा"],
    kind: "variety-release-reference",
    approvalMeeting: "54th Joint AGRESCO 2026",
    approvalYear: 2026,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    applicability:
      "VNMKV's 2026 profile names Parbhani Bottle Gourd among five varieties approved at the 54th Joint AGRESCO 2026. The accessible profile does not state the notified zone, season or agronomic package.",
    matchReason:
      "The crop is bottle gourd and the farm location is within VNMKV's Marathwada jurisdiction.",
    verificationStatus: SOURCE_NOTE,
  },
  {
    id: "vnmkv-2026-bitter-gourd-parbhani",
    title: "Parbhani Bitter Gourd variety",
    crop: "Bitter Gourd",
    cropAliases: ["bitter gourd", "bitter melon", "karela", "karle", "कारले", "करेला"],
    kind: "variety-release-reference",
    approvalMeeting: "54th Joint AGRESCO 2026",
    approvalYear: 2026,
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    sourcePage: SOURCE_PAGE,
    applicability:
      "VNMKV's 2026 profile names Parbhani Bitter Gourd among five varieties approved at the 54th Joint AGRESCO 2026. The accessible profile does not state the notified zone, season or agronomic package.",
    matchReason:
      "The crop is bitter gourd and the farm location is within VNMKV's Marathwada jurisdiction.",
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

function includesAny(haystack: string, values: string[]): boolean {
  return values.some((value) => haystack.includes(normalize(value)));
}

function isMarathwadaLocation(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("marathwada") || includesAny(normalized, MARATHWADA_DISTRICTS);
}

function matchesEntry(entry: Vnmkv2026Entry, input: Vnmkv2026FarmInput): boolean {
  if (!normalize(input.crop) || !normalize(input.location)) return false;
  if (!isMarathwadaLocation(input.location)) return false;
  return includesAny(normalize(input.crop), entry.cropAliases);
}

export function buildVnmkv2026Context(input: Vnmkv2026FarmInput): {
  promptContext: string;
  matchedRecommendations: Vnmkv2026Reference[];
} {
  const matched = ENTRIES.filter((entry) => matchesEntry(entry, input));
  const matchedRecommendations = matched.map((entry) => ({
    id: entry.id,
    title: entry.title,
    crop: entry.crop,
    kind: entry.kind,
    approvalMeeting: entry.approvalMeeting,
    approvalYear: entry.approvalYear,
    sourceLabel: entry.sourceLabel,
    sourceUrl: entry.sourceUrl,
    sourcePage: entry.sourcePage,
    applicability: entry.applicability,
    matchReason: entry.matchReason,
    verificationStatus: entry.verificationStatus,
  }));

  if (!matched.length) {
    return {
      promptContext:
        "VNMKV Parbhani 2026 variety-release check: no indexed variety reference matched the supplied crop and Marathwada location. Do not invent a VNMKV match.",
      matchedRecommendations,
    };
  }

  return {
    promptContext: [
      "VNMKV PARBHANI — 2026 VARIETY-RELEASE REFERENCES:",
      ...matched.map((entry) =>
        [
          "- " + entry.title + " (" + entry.approvalMeeting + ")",
          "Evidence: VNMKV's official 2026 profile names this variety among five crop varieties approved by the university.",
          "Applicability caveat: " + entry.applicability,
          "Source: " + SOURCE_URL + " (" + SOURCE_PAGE + ")",
        ].join("\n"),
      ),
      SOURCE_NOTE,
      "These records confirm names in a university profile only. Do not claim crop suitability, a recommended sowing season, yield, resistance, notified zone, seed availability or a complete cultivation package unless a current official release notification and university package independently confirm it.",
      "Do not treat these variety references as a crop ranking or as fertilizer/pesticide prescriptions.",
    ].join("\n\n"),
    matchedRecommendations,
  };
}

export const VNMKV_2026_SOURCE_URL = SOURCE_URL;
export const VNMKV_2026_APPROVED_TECHNOLOGY_RECOMMENDATION_COUNT = 41;
export const VNMKV_2026_INDEXED_VARIETY_REFERENCE_COUNT = ENTRIES.length;
