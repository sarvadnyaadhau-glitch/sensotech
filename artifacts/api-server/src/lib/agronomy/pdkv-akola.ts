/**
 * PDKV Akola — AGRESCO-approved Soil Science research recommendations.
 *
 * Source page: https://www.pdkv.ac.in/?page_id=3297
 * University jurisdiction: eleven districts of Vidarbha
 *   https://www.pdkv.ac.in/?page_id=57
 *
 * IMPORTANT:
 * - The Soil Science page says "Approved in AGRESCO" but does not display
 *   the approval/publication year for each recommendation.
 * - The university separately lists a 2026 Joint AGRESCO edition, but its
 *   English link is not published as a clickable URL on the index page.
 * - Therefore, these records are research references only, not verified
 *   current-year fertilizer prescriptions. Keep exact rates in the source
 *   record for later validation; do not send them to the farmer-facing LLM.
 */

export type PdkvFarmInput = {
  crop: string;
  cropStage: string;
  soilType: string;
  irrigationMethod: string;
  location: string;
  cropSequence?: string;
};

export type PdkvSourceReference = {
  id: string;
  title: string;
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  approvalStatus: string;
  publicationYear: number | null;
};

type PdkvAdvisory = PdkvSourceReference & {
  cropAliases: string[];
  requiredIrrigation?: string[];
  requiredSoilTerms?: string[];
  requiredSequenceTerms?: string[];
  requiredLocationTerms?: string[];
  requiredDistricts?: string[];
  farmerGuidance: string;
  sourceRecommendation: string;
};

const SOIL_SCIENCE_SOURCE = "https://www.pdkv.ac.in/?page_id=3297";
const UNIVERSITY_SOURCE = "https://www.pdkv.ac.in/?page_id=57";
const SOURCE_TITLE = "PDKV Department of Soil Science — Research Recommendations (Approved in AGRESCO)";
const APPROVAL_STATUS = "Approved in AGRESCO; individual approval year is not displayed on the source page";

const VIDARBHA_DISTRICTS = [
  "akola",
  "amravati",
  "buldana",
  "buldhana",
  "washim",
  "yavatmal",
  "wardha",
  "nagpur",
  "bhandara",
  "gondia",
  "gondiya",
  "chandrapur",
  "gadchiroli",
];

const EASTERN_VIDARBHA_DISTRICTS = [
  "bhandara",
  "gondia",
  "gondiya",
  "chandrapur",
  "gadchiroli",
];

const ADVISORIES: PdkvAdvisory[] = [
  {
    id: "pdkv-rainfed-cotton-integrated-nutrient-management",
    title: "Integrated nutrient management in rainfed cotton",
    applicability: "Cotton grown under rainfed conditions in PDKV's Vidarbha jurisdiction.",
    matchReason: "The selected crop is cotton and the irrigation method is explicitly rainfed.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    requiredIrrigation: ["rainfed"],
    farmerGuidance:
      "PDKV has an AGRESCO-approved research entry for integrated nutrient management in rainfed cotton that combines mineral fertilizer with organic inputs such as farmyard manure or glyricidia green loppings. Treat this as a locally relevant research reference, not an automatic field dose.",
    sourceRecommendation:
      "For rainfed cotton, 50% recommended fertilizer dose (25 kg N + 12.5 kg P per ha) with FYM at 5 t/ha or glyricidia green loppings at 30 DAS is stated in the source page.",
  },
  {
    id: "pdkv-drip-cotton-fertigation",
    title: "Nutrient management in cotton through drip irrigation",
    applicability: "Cotton fields explicitly using drip irrigation in PDKV's Vidarbha jurisdiction.",
    matchReason: "The selected crop is cotton and the irrigation method is explicitly drip.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    requiredIrrigation: ["drip"],
    farmerGuidance:
      "PDKV has an AGRESCO-approved research entry for nutrient application through drip fertigation in cotton. A current, crop-stage-specific schedule and the field's laboratory soil-test result must be checked before deciding product or quantity.",
    sourceRecommendation:
      "The source states that fertilizer dose through fertigation in drip-irrigated cotton can be reduced to 50% of the recommended fertilizer dose while achieving yields comparable with 100% recommended dose through conventional soil application.",
  },
  {
    id: "pdkv-sunflower-integrated-nutrient-management",
    title: "Integrated nutrient management in sunflower",
    applicability: "Sunflower in PDKV's Vidarbha jurisdiction.",
    matchReason: "The selected crop is sunflower and the farm location falls within PDKV's stated jurisdiction.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["sunflower", "सूर्यफूल"],
    farmerGuidance:
      "PDKV has an AGRESCO-approved sunflower research entry combining organic manure, balanced NPK, sulphur nutrition and foliar boron at flowering. Verify the current package of practices and field test before choosing products or rates.",
    sourceRecommendation:
      "The source states 15 t FYM/ha + 40:60:40 kg NPK/ha + 25 kg sulphur/ha through gypsum, with 0.2% borax spray during flowering.",
  },
  {
    id: "pdkv-sorghum-wheat-vertisol-sequence",
    title: "Integrated nutrient management in sorghum–wheat sequence on Vertisols",
    applicability: "A confirmed sorghum–wheat crop sequence on soil explicitly identified as Vertisol.",
    matchReason: "Both crops are present in the supplied crop sequence and soil type explicitly says Vertisol.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["sorghum", "jowar", "wheat", "ज्वार", "गहू"],
    requiredSoilTerms: ["vertisol"],
    requiredSequenceTerms: ["sorghum", "wheat"],
    farmerGuidance:
      "PDKV has an AGRESCO-approved long-term research entry for the sorghum–wheat sequence on Vertisols, combining crop-specific fertilizer recommendations with farmyard manure. This sequence-specific guidance must not be applied to a single crop or another soil class.",
    sourceRecommendation:
      "The source states 100:50:40 kg NPK/ha plus 10 t FYM/ha for sorghum and 120:60:60 kg NPK/ha for irrigated wheat in the sequence.",
  },
  {
    id: "pdkv-soybean-wheat-vertisol-sequence",
    title: "Long-term nutrient management in soybean–wheat sequence",
    applicability: "A confirmed soybean–wheat crop sequence on soil explicitly identified as Vertisol.",
    matchReason: "Both crops are present in the supplied crop sequence and soil type explicitly says Vertisol.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["soybean", "soyabean", "सोयाबीन", "wheat", "गेहूं", "गहू"],
    requiredSoilTerms: ["vertisol"],
    requiredSequenceTerms: ["soybean", "wheat"],
    farmerGuidance:
      "PDKV has an AGRESCO-approved long-term research entry for the soybean–wheat sequence that includes organic nutrient sources and sulphur/zinc management for soybean, followed by a wheat nutrient recommendation. Apply only to the confirmed sequence and verify soil-test micronutrient status.",
    sourceRecommendation:
      "The source describes 50% of nitrogen through organic materials and 50% through chemical fertilizer, with 20 kg sulphur and 2.5 kg zinc/ha for soybean; the recommended dose is applied to wheat.",
  },
  {
    id: "pdkv-eastern-vidarbha-rice-medium-soil",
    title: "Nutrient management in rice in eastern Vidarbha",
    applicability: "Rice on medium soil in eastern Vidarbha; location must be in an eastern Vidarbha district.",
    matchReason: "The crop is rice, the supplied soil description includes medium soil, and the district is in PDKV's eastern Vidarbha grouping.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["rice", "paddy", "धान", "भात"],
    requiredSoilTerms: ["medium"],
    requiredDistricts: EASTERN_VIDARBHA_DISTRICTS,
    farmerGuidance:
      "PDKV lists a separate research recommendation for rice on medium soil in eastern Vidarbha. Do not extend this regional recommendation to western or central Vidarbha; verify the current rice package and field conditions.",
    sourceRecommendation:
      "The source states a 125:62.5:62.5 kg NPK/ha fertilizer dose for rice on medium soil in eastern Vidarbha, with additional nitrogen-source timing notes.",
  },
  {
    id: "pdkv-purna-valley-sodic-soil-amendment",
    title: "Management of salt-affected soils of Purna Valley",
    applicability: "Confirmed sodic/saline soil in the Purna Valley; source discusses cotton, sorghum and green gram.",
    matchReason: "The farm location explicitly identifies Purna Valley, the soil description identifies sodic/saline conditions, and the crop matches the source.",
    sourceLabel: SOURCE_TITLE,
    sourceUrl: SOIL_SCIENCE_SOURCE,
    approvalStatus: APPROVAL_STATUS,
    publicationYear: null,
    cropAliases: ["cotton", "sorghum", "jowar", "green gram", "mung", "moong", "मूग"],
    requiredSoilTerms: ["sodic", "saline", "alkali"],
    requiredLocationTerms: ["purna valley", "purna"],
    farmerGuidance:
      "PDKV has research entries for managing salt-affected soils in the Purna Valley using gypsum and organic amendments. This is not a general remedy for black soil: confirm sodicity and gypsum requirement through a laboratory soil test before any amendment.",
    sourceRecommendation:
      "The source describes gypsum with FYM or pressmud before sowing for specific sodic Purna Valley soils, and separate gypsum-bed/irrigation approaches for alkali water.",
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

function includesAny(haystack: string, terms: string[]): boolean {
  return terms.some((term) => haystack.includes(normalize(term)));
}

function includesAll(haystack: string, terms: string[]): boolean {
  return terms.every((term) => haystack.includes(normalize(term)));
}

function isPdkvVidarbhaLocation(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("vidarbha") || includesAny(normalized, VIDARBHA_DISTRICTS);
}

function matchesAdvisory(advisory: PdkvAdvisory, input: PdkvFarmInput): boolean {
  const crop = normalize(input.crop);
  const soil = normalize(input.soilType);
  const irrigation = normalize(input.irrigationMethod);
  const location = normalize(input.location);
  const sequence = normalize(input.cropSequence ?? "");

  if (!isPdkvVidarbhaLocation(input.location)) return false;
  if (!includesAny(crop, advisory.cropAliases)) return false;

  if (advisory.requiredIrrigation?.length && !includesAny(irrigation, advisory.requiredIrrigation)) {
    return false;
  }
  if (advisory.requiredSoilTerms?.length && !includesAny(soil, advisory.requiredSoilTerms)) {
    return false;
  }
  if (advisory.requiredSequenceTerms?.length && !includesAll(sequence, advisory.requiredSequenceTerms)) {
    return false;
  }
  if (advisory.requiredLocationTerms?.length && !includesAny(location, advisory.requiredLocationTerms)) {
    return false;
  }
  if (advisory.requiredDistricts?.length && !includesAny(location, advisory.requiredDistricts)) {
    return false;
  }

  return true;
}

export function buildPdkvAdvisoryContext(input: PdkvFarmInput): {
  promptContext: string;
  matchedAdvisories: PdkvSourceReference[];
} {
  const matched = ADVISORIES.filter((advisory) => matchesAdvisory(advisory, input));
  const matchedAdvisories: PdkvSourceReference[] = matched.map((advisory) => ({
    id: advisory.id,
    title: advisory.title,
    applicability: advisory.applicability,
    matchReason: advisory.matchReason,
    sourceLabel: advisory.sourceLabel,
    sourceUrl: advisory.sourceUrl,
    approvalStatus: advisory.approvalStatus,
    publicationYear: advisory.publicationYear,
  }));

  if (matched.length === 0) {
    return {
      promptContext: isPdkvVidarbhaLocation(input.location)
        ? "PDKV check: no PDKV Soil Science advisory matched every supplied crop, soil, irrigation, sequence and regional condition. Do not invent a PDKV match or cite a PDKV recommendation for this farm."
        : "PDKV check: no PDKV recommendation is available for this request because the farm location is not confirmed within the university's eleven-district Vidarbha jurisdiction. Do not assume Akola/Vidarbha applicability.",
      matchedAdvisories,
    };
  }

  const records = matched.map((advisory) =>
    [
      "- " + advisory.title,
      "Applicability: " + advisory.applicability,
      "Why matched: " + advisory.matchReason,
      "Farmer-facing summary: " + advisory.farmerGuidance,
      "Research source text (reference only; not a current dose): " + advisory.sourceRecommendation,
    ].join("\n"),
  );

  return {
    promptContext: [
      "PDKV AKOLA AGRONOMY SOURCE CONTEXT:",
      "Only the following entries matched the supplied field information:",
      ...records,
      "Source: " + SOIL_SCIENCE_SOURCE,
      "Source-year limitation: this Soil Science page says the recommendations were approved in AGRESCO but does not show each recommendation's approval year. The PDKV website separately lists a 2026 Joint AGRESCO edition; do not assume these page entries are from that edition.",
      "Use this only as a source-backed research reference. Do not present any numeric fertilizer quantity, concentration, gypsum requirement or schedule from this page as a current prescription. Do not generalize beyond the exact matched crop, location, soil, irrigation and crop-sequence conditions. A current-year university package and laboratory soil test are needed before exact rates are advised.",
    ].join("\n\n"),
    matchedAdvisories,
  };
}

export const PDKV_SOURCE_INDEX_URL = "https://www.pdkv.ac.in/?page_id=124";
export const PDKV_UNIVERSITY_JURISDICTION_URL = UNIVERSITY_SOURCE;
