/**
 * Mahatma Phule Krishi Vidyapeeth (MPKV), Rahuri — 2026 research recommendations.
 *
 * Official PDF: https://www.mpkv.ac.in/Uploads/Research/20261027_115327_5b42efd8f990e9156cab3c7d463b64f9.pdf
 * The source contains 78 numbered recommendations from agronomy, soil science,
 * horticulture, plant protection, engineering, digital agriculture and social
 * sciences. This is a selected farmer-relevant index, not all 78 items.
 *
 * Numeric chemical and fertilizer prescriptions remain sourceDetail-only.
 * Farmer-facing prompts receive non-numeric applicability and evidence summaries.
 */

export type Mpkv2026FarmInput = {
  crop: string;
  cropStage?: string;
  soilType?: string;
  irrigationMethod?: string;
  location: string;
  season?: string;
  cropSequence?: string;
  productionSystem?: string;
  cropPurpose?: string;
};

export type Mpkv2026Reference = {
  id: string;
  title: string;
  kind: "crop-practice" | "nutrient-management" | "cropping-system" | "crop-protection" | "horticulture" | "post-harvest" | "water-management" | "digital-agriculture" | "farm-machinery" | "livestock" | "market-intelligence" | "value-addition" | "agri-enterprise" | "research-evidence" | "extension";
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  releaseYear: 2026;
  sourceRecommendationNumber: number;
  sourcePage: string;
  verificationStatus: string;
};

type MpkvEntry = Mpkv2026Reference & {
  cropAliases: string[];
  requiredDistricts?: string[];
  requiredSoilTerms?: string[];
  requiredSeason?: string[];
  requiredSequenceTerms?: string[];
  requiredSequenceAny?: string[];
  requiredPurposeTerms?: string[];
  requiredStageTerms?: string[];
  requiredIrrigation?: string[];
  requiredProductionSystems?: string[];
  farmerGuidance: string;
  sourceDetail: string;
};

const SOURCE_URL = "https://www.mpkv.ac.in/Uploads/Research/20261027_115327_5b42efd8f990e9156cab3c7d463b64f9.pdf";
const SOURCE_LABEL = "MPKV Rahuri — Research Recommendations Released during 2026";
const SOURCE_NOTE = "Official MPKV 2026 research recommendations. Verify district/zone, crop type, soil, stage and product registration before operational use.";

const MAHARASHTRA_DISTRICTS = [
  "akola","amravati","buldana","buldhana","washim","yavatmal","wardha","nagpur","bhandara","gondia","gadchiroli","chandrapur",
  "ahmednagar","ahilyanagar","dhule","jalgaon","nashik","pune","satara","solapur","sangli","kolhapur","thane","palghar","raigad","ratnagiri","sindhudurg","aurangabad","sambhajinagar","jalna","beed","latur","osmanabad","dharashiv","nanded","parbhani","hingoli"
];
const WESTERN_MAHARASHTRA_DISTRICTS = [
  "ahmednagar","ahilyanagar","dhule","jalgaon","nashik","pune","satara","solapur","sangli","kolhapur"
];

type MpkvEntryDraft = Omit<MpkvEntry, "sourceLabel" | "sourceUrl" | "releaseYear" | "verificationStatus">;

const RAW_ENTRIES: MpkvEntryDraft[] = [
  {
    "id": "mpkv-2026-organic-turmeric",
    "sourceRecommendationNumber": 3,
    "title": "Organic turmeric nutrient management and bio-fertigation",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "turmeric",
      "haldi",
      "हळद"
    ],
    "requiredSeason": [
      "kharif"
    ],
    "requiredProductionSystems": [
      "organic"
    ],
    "applicability": "Organic turmeric cultivation under MPKV's 2026 nutrient-management recommendation.",
    "matchReason": "Crop is turmeric and production system is confirmed organic.",
    "farmerGuidance": "MPKV includes a split organic nutrient programme using FYM, vermicompost, neem cake and poultry manure, with Jeevamrut bio-fertigation during crop growth. This is a research reference; validate soil test, source quality, nutrient analysis and local organic-certification rules before planning quantities.",
    "sourceDetail": "Source recommendation 3 gives an N:P2O5:K2O equivalent and individual organic-source quantities, plus timed Jeevamrut applications. Exact quantities withheld from farmer-facing context."
  },
  {
    "id": "mpkv-2026-organic-pigeonpea-intercropping",
    "sourceRecommendationNumber": 4,
    "title": "Organic pigeonpea with soybean or green-gram intercropping",
    "kind": "cropping-system",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "arhar",
      "तूर"
    ],
    "requiredSequenceAny": [
      "soybean",
      "green gram",
      "mung bean",
      "मूग"
    ],
    "requiredProductionSystems": [
      "organic"
    ],
    "applicability": "Organic farming where pigeonpea is intercropped with soybean or green gram.",
    "matchReason": "Crop sequence explicitly confirms pigeonpea plus soybean or green gram and organic management.",
    "farmerGuidance": "MPKV recommends pigeonpea paired with soybean or green gram as an organic intercropping system. Confirm row ratio, local rainfall, sowing window, seed availability and competition for light/water with the current district package before adopting.",
    "sourceDetail": "Source recommendation 4 specifies a 1:5 pigeonpea-to-companion-crop arrangement."
  },
  {
    "id": "mpkv-2026-kharif-sesame",
    "sourceRecommendationNumber": 7,
    "title": "Kharif sesame nutrient-management practice",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "sesame",
      "til",
      "तिळ",
      "तीळ"
    ],
    "requiredSeason": [
      "kharif"
    ],
    "applicability": "Kharif sesame in Maharashtra.",
    "matchReason": "Crop is sesame and season is Kharif.",
    "farmerGuidance": "MPKV includes a split nutrient-management recommendation for Kharif sesame. Confirm the soil-test result, nutrient basis, rainfall and current package before deriving field-specific fertilizer quantities.",
    "sourceDetail": "Source recommendation 7 provides an N:P2O5:K2O schedule with phosphorus and potassium basal and nitrogen split between sowing and 30 days after sowing."
  },
  {
    "id": "mpkv-2026-roselle-groundnut",
    "sourceRecommendationNumber": 8,
    "title": "Roselle–groundnut cropping system",
    "kind": "cropping-system",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "roselle",
      "ambadi",
      "hibiscus",
      "अंबाडी"
    ],
    "requiredSequenceTerms": [
      "groundnut",
      "peanut",
      "शेंगदाणा"
    ],
    "applicability": "Roselle-based cropping systems with groundnut as the companion crop.",
    "matchReason": "Crop sequence explicitly contains roselle and groundnut.",
    "farmerGuidance": "MPKV identifies Roselle–groundnut as a promising cropping system for production and returns. Verify local season, variety, soil drainage, sowing windows and market demand before selecting the sequence.",
    "sourceDetail": "Source recommendation 8 lists Roselle–groundnut as the recommended cropping system."
  },
  {
    "id": "mpkv-2026-summer-brinjal-fertigation",
    "sourceRecommendationNumber": 9,
    "title": "Summer brinjal STCR-based fertigation research",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "brinjal",
      "eggplant",
      "aubergine",
      "वांगी",
      "बैंगन"
    ],
    "requiredSeason": [
      "summer"
    ],
    "requiredIrrigation": [
      "drip",
      "fertigation"
    ],
    "applicability": "Summer brinjal under fertigation with soil-test and FYM data available.",
    "matchReason": "Crop is brinjal, season is summer and the irrigation method includes fertigation.",
    "farmerGuidance": "MPKV provides an STCR-based nutrient calculation approach for summer brinjal with FYM and a staged fertigation split. Do not use generic nutrient totals; the calculation depends on target yield, soil-test nutrients and FYM nutrient contribution. Use only in a validated deterministic calculator.",
    "sourceDetail": "Source recommendation 9 gives STCR equations for target yield and split percentages after transplanting. Equations and numerical values are retained in source notes, not farmer-facing prompt context."
  },
  {
    "id": "mpkv-2026-sweet-corn-nutrition",
    "sourceRecommendationNumber": 10,
    "title": "Sweet-corn foliar nutrition at early crop stages",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "sweet corn",
      "sweetcorn",
      "मका",
      "maize"
    ],
    "applicability": "Sweet corn in Maharashtra with the general recommended fertilizer package applied.",
    "matchReason": "Crop is sweet corn and the farm requests nutrient-management guidance.",
    "farmerGuidance": "MPKV includes two timed foliar nutrient applications for sweet corn alongside the general recommended fertilizer programme. Check crop stage, water quality, leaf condition and current local package before use; do not substitute this research schedule for a soil-test-based plan.",
    "sourceDetail": "Source recommendation 10 lists two 19:19:19 foliar applications at 30 and 45 days after sowing together with GRDF and FYM."
  },
  {
    "id": "mpkv-2026-paddy-briquette-nutrients",
    "sourceRecommendationNumber": 11,
    "title": "Paddy nutrient management using urea-DAP briquettes",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "paddy",
      "rice",
      "dhan",
      "भात",
      "धान"
    ],
    "applicability": "Transplanted paddy in Maharashtra using briquette-based basal nutrient placement.",
    "matchReason": "Crop is rice/paddy and cultivation method is transplanted paddy.",
    "farmerGuidance": "MPKV includes a paddy nutrition practice using urea-DAP briquettes and stage-specific micronutrient foliar applications. Verify transplanting system, soil-test data, water regime and locally approved product formulation before deriving application quantities.",
    "sourceDetail": "Source recommendation 11 gives briquette nutrient quantities and zinc/boron spray concentrations at tillering and panicle initiation. Exact quantities are withheld."
  },
  {
    "id": "mpkv-2026-saline-sodic-soybean-wheat",
    "sourceRecommendationNumber": 12,
    "title": "Soybean–wheat sequence for saline-sodic soils",
    "kind": "cropping-system",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन",
      "wheat",
      "गेहूं",
      "गहू"
    ],
    "requiredSequenceTerms": [
      "soybean",
      "wheat"
    ],
    "requiredSoilTerms": [
      "saline",
      "sodic",
      "saline sodic",
      "कसदार"
    ],
    "applicability": "Soybean–wheat sequence on saline-sodic soils in Maharashtra.",
    "matchReason": "Crop sequence and soil context match MPKV's saline-sodic soil recommendation.",
    "farmerGuidance": "MPKV includes a soil-reclamation and microbial-consortium approach for soybean–wheat on saline-sodic soils. Confirm soil EC, ESP/SAR, gypsum requirement, irrigation-water quality and the exact consortium identity before any treatment plan.",
    "sourceDetail": "Source recommendation 12 describes sulphur powder as a soil amendment, microbial consortium drenching and separate soybean/wheat GRDF schedules. Exact quantities are withheld."
  },
  {
    "id": "mpkv-2026-potato-micrograde",
    "sourceRecommendationNumber": 13,
    "title": "Potato micronutrient management with Phule Micro Grade products",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 1",
    "cropAliases": [
      "potato",
      "batata",
      "बटाटा",
      "आलू"
    ],
    "applicability": "Potato after planting under the standard recommended fertilizer programme.",
    "matchReason": "Crop is potato and the farmer asks about micronutrient management.",
    "farmerGuidance": "MPKV includes Phule Micro Grade soil-application or liquid-drench options for potato alongside the general fertilizer recommendation. Confirm exact product formulation, registration, soil analysis and crop stage before calculating a dose.",
    "sourceDetail": "Source recommendation 13 lists Micro Grade-I soil application or Phule Liquid Micro Grade-II drenching at specified crop stages. Exact quantities are withheld."
  },
  {
    "id": "mpkv-2026-adsali-sugarcane-medium-deep",
    "sourceRecommendationNumber": 14,
    "title": "Adsali sugarcane nutrient management for medium-deep soils",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 2",
    "cropAliases": [
      "sugarcane",
      "ऊस",
      "गन्ना"
    ],
    "requiredSeason": [
      "adsali",
      "long duration"
    ],
    "applicability": "Adsali sugarcane on medium-deep soils in Maharashtra.",
    "matchReason": "Crop is sugarcane, crop type is Adsali and soil is medium-deep.",
    "requiredSoilTerms": [
      "medium deep",
      "medium-depth",
      "medium deep soil"
    ],
    "farmerGuidance": "MPKV includes a revised nutrient-management recommendation for Adsali sugarcane on medium-deep soils. Soil depth, yield target, water availability and local package must be confirmed before using the quantitative prescription.",
    "sourceDetail": "Source recommendation 14 specifies fertilizer totals and FYM for Adsali sugarcane on medium-deep Maharashtra soils. Exact nutrient rates are withheld."
  },
  {
    "id": "mpkv-2026-adsali-sugarcane-split-n",
    "sourceRecommendationNumber": 15,
    "title": "Adsali sugarcane split nitrogen and potassium schedule",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 2",
    "cropAliases": [
      "sugarcane",
      "ऊस",
      "गन्ना"
    ],
    "requiredSeason": [
      "adsali"
    ],
    "applicability": "Adsali sugarcane on medium-deep soils under the MPKV staged nutrient programme.",
    "matchReason": "Crop is sugarcane and the crop type is Adsali.",
    "requiredSoilTerms": [
      "medium deep",
      "medium-depth",
      "medium deep soil"
    ],
    "farmerGuidance": "MPKV gives a staged N and K application schedule for Adsali sugarcane. Match it only to the stated soil and crop type, and verify crop age, nutrient units and local package before using it in a fertilizer calculator.",
    "sourceDetail": "Source recommendation 15 contains percentage splits by planting and later crop stages. Percentages retained for deterministic validation only."
  },
  {
    "id": "mpkv-2026-banana-pseudostem-compost",
    "sourceRecommendationNumber": 16,
    "title": "Compost production from shredded banana pseudostem",
    "kind": "post-harvest",
    "sourcePage": "PDF page 2",
    "cropAliases": [
      "banana",
      "केळी",
      "केला"
    ],
    "requiredPurposeTerms": [
      "pseudostem compost",
      "banana residue",
      "composting",
      "residue management"
    ],
    "applicability": "Banana farms after bunch harvest with pseudostem residues available.",
    "matchReason": "Crop is banana and farm purpose identifies post-harvest pseudostem residue handling.",
    "farmerGuidance": "MPKV describes converting shredded banana pseudostem into compost using nutrient and decomposer inputs. Confirm compost maturity, pathogen control, input compatibility and safe handling before field use.",
    "sourceDetail": "Source recommendation 16 specifies urea, SSP and a decomposing culture per tonne of shredded pseudostem. Exact quantities withheld."
  },
  {
    "id": "mpkv-2026-bamboo-carbon-western",
    "sourceRecommendationNumber": 17,
    "title": "Dendrocalamus strictus planting for carbon and soil improvement",
    "kind": "cropping-system",
    "sourcePage": "PDF page 2",
    "cropAliases": [
      "bamboo",
      "dendrocalamus strictus",
      "manvel",
      "बांबू"
    ],
    "requiredDistricts": [
      "western maharashtra",
      "ahilyanagar",
      "ahmednagar",
      "dhule",
      "jalgaon",
      "nashik",
      "pune",
      "satara",
      "solapur",
      "sangli",
      "kolhapur"
    ],
    "applicability": "Bamboo plantations in Western Maharashtra soils.",
    "matchReason": "Crop is Dendrocalamus strictus and farm location is within the stated Western Maharashtra jurisdiction.",
    "farmerGuidance": "MPKV identifies Dendrocalamus strictus as a bamboo option for carbon storage and soil-property improvement in Western Maharashtra. Confirm land tenure, rainfall, species availability, planting density and long-term harvest economics before establishing a plantation.",
    "sourceDetail": "Source recommendation 17 reports carbon-storage and soil-carbon outcomes for Dendrocalamus strictus in Western Maharashtra."
  },
  {
    "id": "mpkv-2026-little-millet-western",
    "sourceRecommendationNumber": 18,
    "title": "Little-millet nutrient management in Western Maharashtra",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 2",
    "cropAliases": [
      "little millet",
      "kutki",
      "vari",
      "कुटकी",
      "वरी"
    ],
    "requiredDistricts": [
      "western maharashtra",
      "ahilyanagar",
      "ahmednagar",
      "dhule",
      "jalgaon",
      "nashik",
      "pune",
      "satara",
      "solapur",
      "sangli",
      "kolhapur"
    ],
    "applicability": "Little millet cultivation in Western Maharashtra.",
    "matchReason": "Crop is little millet and farm location is in MPKV's stated Western Maharashtra area.",
    "farmerGuidance": "MPKV includes a nutrient-management programme for little millet in Western Maharashtra, including basal and foliar stages. Confirm the district, season, soil test and crop stage before calculating the input plan.",
    "sourceDetail": "Source recommendation 18 specifies a partial recommended fertilizer dose, FYM and staged foliar nutrition. Exact values are withheld."
  },
  {
    "id": "mpkv-2026-high-density-fig",
    "sourceRecommendationNumber": 21,
    "title": "High-density fig orchard management",
    "kind": "horticulture",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "fig",
      "anjeer",
      "अंजीर"
    ],
    "applicability": "High-density fig orchard establishment and management in Maharashtra.",
    "matchReason": "Crop is fig and the request concerns orchard planning or high-density cultivation.",
    "farmerGuidance": "MPKV includes a high-density fig planting and training package with bahar management, drip layout and age-specific nutrient planning. Confirm planting material, orchard age, bahar, soil drainage, water quality and local horticulture package before adopting the layout.",
    "sourceDetail": "Source recommendation 21 specifies planting geometry, pruning and multi-stem training, drip arrangement and nutrient quantities for fully grown trees. Exact measures retained source-side."
  },
  {
    "id": "mpkv-2026-summer-muskmelon-cover",
    "sourceRecommendationNumber": 22,
    "title": "Summer muskmelon mulching and crop-cover practice",
    "kind": "crop-practice",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "muskmelon",
      "kharbuja",
      "खरबूज"
    ],
    "requiredSeason": [
      "summer"
    ],
    "applicability": "Summer muskmelon up to flowering initiation.",
    "matchReason": "Crop is muskmelon and season is summer.",
    "farmerGuidance": "MPKV recommends mulching with a low crop cover up to flowering initiation in summer muskmelon. Verify local heat conditions, irrigation method, cover material, pollination timing and ventilation before adoption.",
    "sourceDetail": "Source recommendation 22 specifies white polypropylene crop cover and mulch until flowering begins."
  },
  {
    "id": "mpkv-2026-summer-watermelon-cover",
    "sourceRecommendationNumber": 23,
    "title": "Summer watermelon mulching and crop-cover practice",
    "kind": "crop-practice",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "watermelon",
      "tarbuj",
      "कलिंगड",
      "तरबूज"
    ],
    "requiredSeason": [
      "summer"
    ],
    "applicability": "Summer watermelon up to flowering initiation.",
    "matchReason": "Crop is watermelon and season is summer.",
    "farmerGuidance": "MPKV recommends mulching and a low crop cover until flowering initiation in summer watermelon. Verify local conditions, irrigation, ventilation, pollination and safe cover removal before adoption.",
    "sourceDetail": "Source recommendation 23 specifies white polypropylene cover with mulch until flowering begins."
  },
  {
    "id": "mpkv-2026-okra-ipm",
    "sourceRecommendationNumber": 31,
    "title": "Okra integrated pest-management research after ETL crossing",
    "kind": "crop-protection",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "okra",
      "bhendi",
      "भेंडी",
      "भिंडी"
    ],
    "requiredPurposeTerms": [
      "pest management",
      "aphid",
      "jassid",
      "shoot and fruit borer",
      "कीड व्यवस्थापन"
    ],
    "applicability": "Okra after field scouting confirms threshold-level aphid, leafhopper or shoot/fruit-borer incidence.",
    "matchReason": "Crop is okra and the farmer is asking about the specified pest complex.",
    "farmerGuidance": "MPKV documents a staged okra pest-management programme triggered only after economic-threshold levels are crossed. Identify the pest, scout correctly, check current CIBRC registration and product label, rotate modes of action and respect pre-harvest intervals. This summary deliberately does not provide spray rates.",
    "sourceDetail": "Source recommendation 31 lists three insecticide applications at 15-day intervals after specified ETL thresholds. Exact active-ingredient concentrations, doses and schedule details withheld."
  },
  {
    "id": "mpkv-2026-soybean-leaf-caterpillar-drone",
    "sourceRecommendationNumber": 32,
    "title": "Drone application research for soybean leaf-eating caterpillar",
    "kind": "crop-protection",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "requiredPurposeTerms": [
      "spodoptera",
      "leaf eating caterpillar",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Soybean where field scouting identifies Spodoptera leaf-eating caterpillar above the specified ETL.",
    "matchReason": "Crop is soybean and the query explicitly concerns this caterpillar or drone-based pest-management research.",
    "farmerGuidance": "MPKV reports a drone-based soybean pest-management protocol triggered by field ETL. Confirm pest identity, current pesticide registration and label, licensed drone operator, weather/drift conditions and local extension advice. This is not an automatic spray instruction.",
    "sourceDetail": "Source recommendation 32 specifies flubendiamide drone application and operational settings. No pesticide rates or flight settings passed to farmer-facing context."
  },
  {
    "id": "mpkv-2026-chickpea-pod-borer-drone",
    "sourceRecommendationNumber": 33,
    "title": "Drone application research for chickpea pod borer",
    "kind": "crop-protection",
    "sourcePage": "PDF page 3",
    "cropAliases": [
      "chickpea",
      "gram",
      "bengal gram",
      "harbhara",
      "हरभरा",
      "चना"
    ],
    "requiredPurposeTerms": [
      "pod borer",
      "helicoverpa",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Chickpea where scouting confirms pod borer incidence above the stated ETL.",
    "matchReason": "Crop is chickpea and the farmer asks about pod-borer management.",
    "farmerGuidance": "MPKV includes a drone-based chickpea pod-borer protocol triggered by field scouting. Confirm pest identity, ETL, current product label, drone compliance, weather/drift and local KVK guidance before any action. No chemical rate is provided in this advisory summary.",
    "sourceDetail": "Source recommendation 33 gives a drone application schedule for chlorantraniliprole and flight parameters. Exact rates and operating settings are withheld."
  },
  {
    "id": "mpkv-2026-pigeonpea-pod-borer-drone",
    "sourceRecommendationNumber": 34,
    "title": "Drone application research for pigeonpea pod-borer complex",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "arhar",
      "तूर",
      "तुवर"
    ],
    "requiredPurposeTerms": [
      "pod borer",
      "helicoverpa",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Pigeonpea after field scouting confirms the pod-borer complex above ETL.",
    "matchReason": "Crop is pigeonpea and farmer query concerns pod-borer-complex management.",
    "farmerGuidance": "MPKV includes a drone-based pigeonpea pod-borer-complex research protocol. Scout and correctly identify the pest, confirm ETL, check current labels and waiting periods, and use only a compliant certified operator. The record is evidence, not an automatic pesticide recommendation.",
    "sourceDetail": "Source recommendation 34 contains pesticide and drone operating parameters; withheld from farmer-facing context."
  },
  {
    "id": "mpkv-2026-pigeonpea-integrated-pest",
    "sourceRecommendationNumber": 35,
    "title": "Pigeonpea integrated management for Maruca, pod borer and pod fly",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "arhar",
      "तूर",
      "तुवर"
    ],
    "requiredPurposeTerms": [
      "maruca",
      "pod borer",
      "pod fly",
      "pest management"
    ],
    "applicability": "Pigeonpea when scouting identifies one or more of the listed pod-pest complex above ETL.",
    "matchReason": "Crop is pigeonpea and pest query identifies Maruca, pod borer or pod fly.",
    "farmerGuidance": "MPKV includes a sequential pest-management research schedule for the pigeonpea pod-pest complex. Confirm which pest is present and whether its ETL is crossed; verify product labels, mode-of-action rotation, waiting periods and district advisory before any intervention.",
    "sourceDetail": "Source recommendation 35 lists a sequence of insecticide applications at 15-day intervals after pest-specific ETLs. Exact chemical rates/schedule withheld."
  },
  {
    "id": "mpkv-2026-grape-thrips",
    "sourceRecommendationNumber": 36,
    "title": "Grape thrips management research after ETL",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "grape",
      "grapes",
      "द्राक्ष"
    ],
    "requiredPurposeTerms": [
      "thrips",
      "thrip",
      "pest management"
    ],
    "applicability": "Grape vines with thrips incidence above the specified ETL.",
    "matchReason": "Crop is grape and the pest query identifies thrips.",
    "farmerGuidance": "MPKV documents a thrips-management research treatment triggered only when scouting crosses ETL. Confirm pest identity and current product registration, label, resistance-management and pre-harvest interval with the local horticulture/KVK advisor.",
    "sourceDetail": "Source recommendation 36 lists two alternative product approaches. Exact concentrations and doses withheld."
  },
  {
    "id": "mpkv-2026-cotton-sucking-pests-drone",
    "sourceRecommendationNumber": 37,
    "title": "Drone application research for cotton sucking pests",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredPurposeTerms": [
      "aphid",
      "jassid",
      "thrips",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Cotton where scouting confirms sucking-pest ETL.",
    "matchReason": "Crop is cotton and query identifies aphid, jassid or thrips management.",
    "farmerGuidance": "MPKV reports a drone delivery method for cotton sucking-pest management once ETL is crossed. Identify the pest, verify current registered product and label, operator eligibility, weather and buffer conditions before use. This is not a blanket spray recommendation.",
    "sourceDetail": "Source recommendation 37 contains a drone spray treatment and operating settings. Exact active ingredients, rates and flight parameters withheld."
  },
  {
    "id": "mpkv-2026-dragonfruit-bagging",
    "sourceRecommendationNumber": 38,
    "title": "Reusable mesh bagging for dragon-fruit fruit-fly management",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "dragon fruit",
      "dragonfruit",
      "pitaya",
      "ड्रॅगन फ्रूट"
    ],
    "requiredPurposeTerms": [
      "fruit fly",
      "fruit protection",
      "bagging"
    ],
    "applicability": "Dragon-fruit fruit-development stage where fruit fly risk is present.",
    "matchReason": "Crop is dragon fruit and the farmer asks about fruit-fly prevention or bagging.",
    "farmerGuidance": "MPKV recommends reusable nylon mesh fruit bags as a physical fruit-fly protection approach in dragon fruit. Verify bag size, airflow, fruit growth, fastening and local pest pressure before adopting.",
    "sourceDetail": "Source recommendation 38 specifies reusable nylon-mesh drawstring bags; bag dimensions retained source-side."
  },
  {
    "id": "mpkv-2026-dragonfruit-mealybug",
    "sourceRecommendationNumber": 39,
    "title": "Dragon-fruit mealybug management research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "dragon fruit",
      "dragonfruit",
      "pitaya",
      "ड्रॅगन फ्रूट"
    ],
    "requiredPurposeTerms": [
      "mealybug",
      "pest management"
    ],
    "applicability": "Dragon-fruit where mealybug infestation has been identified.",
    "matchReason": "Crop is dragon fruit and the pest query explicitly identifies mealybug.",
    "farmerGuidance": "MPKV includes fish-oil rosin soap/liquid approaches for dragon-fruit mealybug. Confirm the pest, formulation, crop-safety, current product label and local recommendation before any application.",
    "sourceDetail": "Source recommendation 39 gives three sprays at 15-day intervals. Exact rates withheld."
  },
  {
    "id": "mpkv-2026-wheat-powdery-mildew",
    "sourceRecommendationNumber": 40,
    "title": "Wheat powdery-mildew disease management research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "wheat",
      "gehun",
      "गहू",
      "गेहूं"
    ],
    "requiredPurposeTerms": [
      "powdery mildew",
      "disease management"
    ],
    "applicability": "Wheat with diagnosed powdery mildew disease.",
    "matchReason": "Crop is wheat and the query identifies powdery mildew.",
    "farmerGuidance": "MPKV includes a combi-fungicide research treatment for wheat powdery mildew after disease appearance. Confirm diagnosis, disease severity, current CIBRC registration, local label and resistance-management advice before any treatment.",
    "sourceDetail": "Source recommendation 40 specifies two applications at a 10-day interval. Active-ingredient concentrations and rates are withheld."
  },
  {
    "id": "mpkv-2026-chickpea-wilt-seed-treatment",
    "sourceRecommendationNumber": 41,
    "title": "Chickpea Fusarium-wilt seed-treatment research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "chickpea",
      "gram",
      "bengal gram",
      "harbhara",
      "हरभरा",
      "चना"
    ],
    "requiredPurposeTerms": [
      "wilt",
      "fusarium wilt",
      "seed treatment",
      "disease management"
    ],
    "applicability": "Chickpea seed before sowing where wilt disease risk is relevant.",
    "matchReason": "Crop is chickpea and the farmer query explicitly asks about wilt or seed treatment.",
    "farmerGuidance": "MPKV includes a seed-treatment research option for chickpea wilt. Confirm the diagnosis, current registration and seed-treatment compatibility, and follow the current label; this record does not supply a dose.",
    "sourceDetail": "Source recommendation 41 lists a prochloraz + tebuconazole seed treatment. Exact rates and formulation instructions are withheld."
  },
  {
    "id": "mpkv-2026-soybean-seed-disease",
    "sourceRecommendationNumber": 42,
    "title": "Soybean seed and soil-borne disease seed-treatment research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "requiredPurposeTerms": [
      "seed treatment",
      "seed-borne disease",
      "soil-borne disease"
    ],
    "applicability": "Soybean seed before sowing where seed/soil-borne disease protection is required.",
    "matchReason": "Crop is soybean and query explicitly asks about seed treatment or seed/soil-borne diseases.",
    "farmerGuidance": "MPKV includes fungicide-based soybean seed-treatment research. Confirm seed health, current product registration and label, compatibility with inoculants and any previously applied seed treatment before use.",
    "sourceDetail": "Source recommendation 42 lists two alternative seed-treatment combinations. Exact composition and rates withheld."
  },
  {
    "id": "mpkv-2026-sugarcane-pokkahboeng",
    "sourceRecommendationNumber": 43,
    "title": "Sugarcane Pokkah-boeng management with MPKV bioconsortium",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "sugarcane",
      "ऊस",
      "गन्ना"
    ],
    "requiredPurposeTerms": [
      "pokkah boeng",
      "pokkahboeng",
      "disease management"
    ],
    "applicability": "Sugarcane after diagnosis of Pokkah-boeng symptoms.",
    "matchReason": "Crop is sugarcane and the disease query identifies Pokkah-boeng.",
    "farmerGuidance": "MPKV includes a fungal-bacterial bioconsortium research approach for Pokkah-boeng in sugarcane. Confirm disease diagnosis, product identity, viability, registration and local extension advice before use.",
    "sourceDetail": "Source recommendation 43 lists three applications after disease appearance. Exact consortium and rates withheld."
  },
  {
    "id": "mpkv-2026-grape-powdery-mildew",
    "sourceRecommendationNumber": 44,
    "title": "Grape powdery-mildew management research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "grape",
      "grapes",
      "द्राक्ष"
    ],
    "requiredPurposeTerms": [
      "powdery mildew",
      "disease management"
    ],
    "applicability": "Grape vines after powdery mildew is identified.",
    "matchReason": "Crop is grape and the disease query identifies powdery mildew.",
    "farmerGuidance": "MPKV includes a gamma-irradiated chitosan and Ampelomyces-based research approach for grape powdery mildew. Verify product identity, registration, crop-safety and local disease-management guidance before use.",
    "sourceDetail": "Source recommendation 44 includes a three-spray research schedule. Exact inputs and quantities withheld."
  },
  {
    "id": "mpkv-2026-onion-fusarium-basal-rot",
    "sourceRecommendationNumber": 45,
    "title": "Onion Fusarium basal-rot management research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "onion",
      "kanda",
      "pyaaz",
      "कांदा",
      "प्याज"
    ],
    "requiredPurposeTerms": [
      "fusarium basal rot",
      "basal rot",
      "disease management",
      "seedling root dip"
    ],
    "applicability": "Onion nursery seedlings or transplanted crops where Fusarium basal rot is a risk.",
    "matchReason": "Crop is onion and the query identifies basal rot or transplant-stage protection.",
    "farmerGuidance": "MPKV includes a fungal-bacterial consortium approach with seedling root dip and subsequent field applications for onion basal rot. Confirm disease diagnosis, product viability, current registration, transplant stage and local package before treatment.",
    "sourceDetail": "Source recommendation 45 gives a consortium-based root dip and repeated application schedule. Exact concentrations and schedule details withheld."
  },
  {
    "id": "mpkv-2026-sodic-soil-suru-sugarcane",
    "sourceRecommendationNumber": 46,
    "title": "Sodic-soil reclamation and Suru sugarcane microbial consortium research",
    "kind": "nutrient-management",
    "sourcePage": "PDF page 4",
    "cropAliases": [
      "sugarcane",
      "ऊस",
      "गन्ना"
    ],
    "requiredSoilTerms": [
      "sodic",
      "saline sodic",
      "alkali soil",
      "alkaline soil"
    ],
    "requiredSeason": [
      "suru"
    ],
    "applicability": "Suru sugarcane on sodic soils in Maharashtra with measured gypsum requirement.",
    "matchReason": "Crop is sugarcane, soil is sodic and crop type is Suru.",
    "farmerGuidance": "MPKV includes a sodic-soil reclamation practice combining gypsum requirement, microbial consortium and the sugarcane nutrient programme. Soil ESP/SAR, pH, EC, water quality and exact gypsum requirement must be tested before design; do not copy a generic dose.",
    "sourceDetail": "Source recommendation 46 specifies alternative halophilic consortia and fertilizer/FYM rates for Suru sugarcane. Exact quantities withheld."
  },
  {
    "id": "mpkv-2026-ridger-equipment",
    "sourceRecommendationNumber": 47,
    "title": "Concave-mouldboard ridger for wider and deeper furrows",
    "kind": "farm-machinery",
    "sourcePage": "PDF page 5",
    "cropAliases": [
      "farm machinery",
      "ridger",
      "furrow formation",
      "कृषि यंत्र"
    ],
    "requiredPurposeTerms": [
      "ridger",
      "furrow",
      "farm machinery",
      "equipment"
    ],
    "applicability": "Field operations requiring wider and deeper furrow formation.",
    "matchReason": "The farmer's purpose explicitly asks about ridgers or furrow-forming equipment.",
    "farmerGuidance": "MPKV recommends a concave-mouldboard ridger for making wider and deeper furrows. Confirm tractor power, soil type, implement compatibility, field moisture and local availability before purchase or use.",
    "sourceDetail": "Source recommendation 47 describes a concave mouldboard for wider/deeper furrows."
  },
  {
    "id": "mpkv-2026-garlic-crop-coefficient",
    "sourceRecommendationNumber": 52,
    "title": "Garlic crop coefficients for irrigation water-demand estimation",
    "kind": "water-management",
    "sourcePage": "PDF page 6",
    "cropAliases": [
      "garlic",
      "lahsun",
      "लसूण",
      "लहसुन"
    ],
    "applicability": "Garlic crop water-demand estimation using crop-coefficient and crop-stage information.",
    "matchReason": "Crop is garlic and the farm is using a water-demand or irrigation-scheduling workflow.",
    "farmerGuidance": "MPKV provides week-wise garlic crop coefficients and an alternative time-based equation for estimating crop water requirement. These are inputs to an ET-based irrigation calculator, not direct irrigation durations; combine them with reference ET, rainfall, soil moisture, root depth and irrigation efficiency.",
    "sourceDetail": "Source recommendation 52 provides weekly Kc values from crop week 1 to 20 and an equation using days since sowing and total crop period. Exact coefficient series retained for deterministic irrigation logic."
  },
  {
    "id": "mpkv-2026-okra-crop-coefficient",
    "sourceRecommendationNumber": 53,
    "title": "Okra crop coefficients for irrigation water-demand estimation",
    "kind": "water-management",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "okra",
      "bhendi",
      "भेंडी",
      "भिंडी"
    ],
    "applicability": "Okra crop water-demand estimation using crop coefficient and crop-stage information.",
    "matchReason": "Crop is okra and the query concerns irrigation water requirements.",
    "farmerGuidance": "MPKV provides week-wise okra crop coefficients and an alternative time-based equation for estimating crop water requirement. Use as an ET-based calculator input, not a standalone irrigation schedule; combine with local weather, soil moisture, rainfall and irrigation efficiency.",
    "sourceDetail": "Source recommendation 53 provides week-wise Kc values and an equation using days since sowing and total crop period. Coefficient series retained for deterministic irrigation logic."
  },
  {
    "id": "mpkv-2026-western-maharashtra-soil-erodibility",
    "sourceRecommendationNumber": 54,
    "title": "MPKV Western Maharashtra soil-erodibility factor GIS map",
    "kind": "digital-agriculture",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "gis",
      "soil erosion",
      "soil erodibility",
      "erosion mapping",
      "मृद धूप"
    ],
    "requiredPurposeTerms": [
      "soil erosion",
      "gis mapping",
      "watershed planning",
      "erosion risk"
    ],
    "requiredDistricts": [
      "western maharashtra",
      "ahilyanagar",
      "ahmednagar",
      "dhule",
      "jalgaon",
      "nashik",
      "pune",
      "satara",
      "solapur",
      "sangli",
      "kolhapur"
    ],
    "applicability": "Soil-erosion risk assessment within MPKV Rahuri's Western Maharashtra jurisdiction.",
    "matchReason": "The request concerns soil erosion/GIS and farm location is within the mapped MPKV jurisdiction.",
    "farmerGuidance": "MPKV recommends a GIS-based soil-erodibility-factor map for its Western Maharashtra jurisdiction. Treat it as a regional planning layer, not a parcel-level soil test; validate farm boundaries, slope, soil cover, land use and current local data before making conservation decisions.",
    "sourceDetail": "Source recommendation 54 is a jurisdiction-wide GIS soil erodibility factor map for MPKV Rahuri."
  },
  {
    "id": "mpkv-2026-phule-runoff-device",
    "sourceRecommendationNumber": 55,
    "title": "Phule Runoff Measuring Device for real-time runoff measurement",
    "kind": "digital-agriculture",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "runoff measurement",
      "phule runoff device",
      "surface runoff",
      "अपवाह"
    ],
    "requiredPurposeTerms": [
      "runoff measurement",
      "water measurement",
      "watershed monitoring"
    ],
    "applicability": "Field experiments, watershed projects or farms needing measured surface-runoff monitoring.",
    "matchReason": "The farmer's purpose explicitly requests runoff measurement or watershed monitoring.",
    "farmerGuidance": "MPKV recommends the Phule Runoff Measuring Device for accurate real-time runoff measurement. Confirm installation conditions, calibration, data logging, service availability and site suitability before procurement.",
    "sourceDetail": "Source recommendation 55 names the Phule Runoff Measuring Device."
  },
  {
    "id": "mpkv-2026-suspended-sediment-device",
    "sourceRecommendationNumber": 56,
    "title": "Phule Suspended Sediment Measuring Device",
    "kind": "digital-agriculture",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "suspended sediment",
      "sediment measurement",
      "water quality",
      "गाळ"
    ],
    "requiredPurposeTerms": [
      "sediment measurement",
      "water quality monitoring",
      "runoff monitoring"
    ],
    "applicability": "Research or watershed sites requiring real-time suspended-sediment concentration measurement.",
    "matchReason": "The request explicitly concerns suspended sediment measurement or water-quality monitoring.",
    "farmerGuidance": "MPKV recommends a sensor-based Phule device for real-time suspended-sediment concentration measurement. Confirm sensor calibration, water sampling conditions, ruggedness and field service before purchase.",
    "sourceDetail": "Source recommendation 56 names the sensor-based Phule Suspended Sediment Measuring Device."
  },
  {
    "id": "mpkv-2026-solapur-rainfall-intensity",
    "sourceRecommendationNumber": 57,
    "title": "Solapur rainfall intensity-frequency-duration relationship",
    "kind": "water-management",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "rainfall intensity",
      "rainwater harvesting",
      "solapur rainfall"
    ],
    "requiredDistricts": [
      "solapur"
    ],
    "requiredPurposeTerms": [
      "rainfall intensity",
      "water harvesting design",
      "drainage design"
    ],
    "applicability": "Rainwater-harvesting and drainage design in Solapur district.",
    "matchReason": "The location is Solapur and the query concerns rainfall intensity or water-harvesting design.",
    "farmerGuidance": "MPKV provides refined location constants for the rainfall intensity-frequency-duration relationship in Solapur district. These constants are location-specific engineering inputs; use the full equation, return period and duration in an engineer-reviewed design, not as a general rainfall forecast.",
    "sourceDetail": "Source recommendation 57 provides Solapur-specific K, a, b and d constants for IFD estimation."
  },
  {
    "id": "mpkv-2026-solapur-water-harvesting-nomograph",
    "sourceRecommendationNumber": 58,
    "title": "Solapur rainfall nomograph for water-harvesting structure design",
    "kind": "water-management",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "solapur water harvesting",
      "rainfall nomograph",
      "water harvesting design"
    ],
    "requiredDistricts": [
      "solapur"
    ],
    "requiredPurposeTerms": [
      "water harvesting",
      "rainfall nomograph",
      "structure design"
    ],
    "applicability": "Water-harvesting structure design in Solapur district.",
    "matchReason": "The location is Solapur and the request concerns water harvesting or rainfall design.",
    "farmerGuidance": "MPKV recommends a Solapur-specific nomograph to estimate rainfall intensity for water-harvesting design. Use the original nomograph and local catchment/site survey under a qualified engineer; do not generalize it outside its district context.",
    "sourceDetail": "Source recommendation 58 describes a Solapur district nomograph for rainfall-intensity estimation."
  },
  {
    "id": "mpkv-2026-livestock-shed-microclimate",
    "sourceRecommendationNumber": 59,
    "title": "Phule microclimate monitoring and control for livestock sheds",
    "kind": "digital-agriculture",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "livestock",
      "dairy",
      "cattle",
      "goat",
      "poultry",
      "animal shed"
    ],
    "requiredPurposeTerms": [
      "livestock shed",
      "animal welfare monitoring",
      "microclimate monitoring"
    ],
    "applicability": "Livestock sheds where temperature, humidity and air quality monitoring can identify environmental stress.",
    "matchReason": "The farm purpose explicitly concerns livestock-shed microclimate or animal stress monitoring.",
    "farmerGuidance": "MPKV recommends the Phule Microclimate Monitoring and Control System for tracking temperature, humidity and air quality in livestock sheds. Confirm sensor calibration, alarm thresholds, housing design, power/connectivity and veterinary interpretation before deployment.",
    "sourceDetail": "Source recommendation 59 describes a microclimate monitoring/control system for livestock shed stress detection."
  },
  {
    "id": "mpkv-2026-phule-garud-cow-assessment",
    "sourceRecommendationNumber": 60,
    "title": "Phule Garud mobile app for cow breed and body-condition assessment",
    "kind": "digital-agriculture",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "cow",
      "cattle",
      "dairy",
      "गाय",
      "गोधन"
    ],
    "requiredPurposeTerms": [
      "breed recognition",
      "body weight estimation",
      "body condition score",
      "cattle assessment"
    ],
    "applicability": "Cattle owners and dairy extension workers assessing cow breed, body-weight estimate and body-condition score.",
    "matchReason": "The request explicitly concerns cow breed recognition, body weight or body-condition scoring.",
    "farmerGuidance": "MPKV recommends the Phule Garud mobile application for cow breed recognition, body-weight estimation and body-condition scoring. Treat its output as a screening aid; confirm weight and health decisions with appropriate weighing and veterinary assessment.",
    "sourceDetail": "Source recommendation 60 lists breed recognition, body-weight estimation and body-condition score assessment."
  },
  {
    "id": "mpkv-2026-variable-rate-fertilizer-system",
    "sourceRecommendationNumber": 61,
    "title": "Phule variable-rate fertilizer application system",
    "kind": "farm-machinery",
    "sourcePage": "PDF page 7",
    "cropAliases": [
      "variable rate fertilizer",
      "precision fertilizer",
      "site specific nutrient",
      "bed planted crop"
    ],
    "requiredPurposeTerms": [
      "variable rate fertilizer",
      "precision agriculture",
      "site specific nitrogen",
      "fertilizer equipment"
    ],
    "applicability": "Bed-planted or bed-sown crops where sensor-based, site-specific nitrogen application is technically appropriate.",
    "matchReason": "The farm purpose explicitly identifies precision nutrient application or the Phule system.",
    "farmerGuidance": "MPKV recommends a tractor-mounted variable-rate fertilizer system using on-the-go sensing for site-specific nitrogen application. Verify sensor calibration, implement compatibility, field maps, nutrient-rate limits and local agronomy before purchase or use.",
    "sourceDetail": "Source recommendation 61 describes automatic site-specific nitrogen application on bed-planted/sown crops."
  },
  {
    "id": "mpkv-2026-pigeonpea-drone-protocol",
    "sourceRecommendationNumber": 62,
    "title": "Pigeonpea pod-borer complex drone application research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 8",
    "cropAliases": [
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "arhar",
      "तूर"
    ],
    "requiredPurposeTerms": [
      "pod borer",
      "pod fly",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Pigeonpea after field scouting confirms the pod-borer complex.",
    "matchReason": "Crop is pigeonpea and the query explicitly concerns pod-borer or pod-fly management using drone delivery.",
    "farmerGuidance": "MPKV includes a drone-based pigeonpea pod-borer-complex research protocol. Verify pest identity and ETL, current registered crop/product label, drone legality, operator eligibility, weather and drift controls before any action. This is not an automatic chemical recommendation.",
    "sourceDetail": "Source recommendation 62 contains a hexa-copter protocol and chemical details. All product doses and flight settings withheld."
  },
  {
    "id": "mpkv-2026-chickpea-drone-pod-borer",
    "sourceRecommendationNumber": 63,
    "title": "Chickpea pod-borer drone application research",
    "kind": "crop-protection",
    "sourcePage": "PDF page 8",
    "cropAliases": [
      "chickpea",
      "gram",
      "bengal gram",
      "harbhara",
      "हरभरा",
      "चना"
    ],
    "requiredPurposeTerms": [
      "pod borer",
      "helicoverpa",
      "drone spraying",
      "pest management"
    ],
    "applicability": "Chickpea after field scouting confirms pod-borer incidence.",
    "matchReason": "Crop is chickpea and the query explicitly concerns pod-borer control using a drone.",
    "farmerGuidance": "MPKV includes a drone-based chickpea pod-borer research protocol. Confirm pest identification, ETL, crop/product label, licensed operator and weather/drift controls before any treatment. This is not a blanket spray instruction.",
    "sourceDetail": "Source recommendation 63 gives a drone operating and insecticide protocol. Exact rates and flight settings withheld."
  },
  {
    "id": "mpkv-2026-phule-vikram-chickpea-package",
    "sourceRecommendationNumber": 64,
    "title": "MPKV Phule Vikram chickpea integrated technology package",
    "kind": "crop-practice",
    "sourcePage": "PDF page 8",
    "cropAliases": [
      "chickpea",
      "gram",
      "bengal gram",
      "harbhara",
      "हरभरा",
      "चना"
    ],
    "applicability": "Chickpea grown using the full MPKV Phule Vikram technology package.",
    "matchReason": "Crop is chickpea and the request concerns Phule Vikram or an integrated chickpea production package.",
    "farmerGuidance": "MPKV reports a yield and economic improvement associated with the combined Phule Vikram chickpea technology package, including seed quality, BBF planting, biofertilizers, interculture, weed management, IPM and sprinkler irrigation. Do not attribute the result to the variety alone; confirm local availability, soil, irrigation and the current package.",
    "sourceDetail": "Source recommendation 64 reports a 30.30% yield increase and 45.15% increase in economic return from adoption of the complete package. These are study results, not guaranteed individual-farm outcomes."
  },
  {
    "id": "mpkv-2026-apiculture-climate-resilience",
    "sourceRecommendationNumber": 65,
    "title": "Climate-resilient apiculture and scientific beekeeping extension",
    "kind": "agri-enterprise",
    "sourcePage": "PDF page 9",
    "cropAliases": [
      "beekeeping",
      "apiculture",
      "honeybee",
      "मधमाशी",
      "मध"
    ],
    "requiredPurposeTerms": [
      "beekeeping",
      "apiculture enterprise",
      "honey production"
    ],
    "applicability": "Beekeepers and farmers interested in scientific beekeeping and diversified honeybee products.",
    "matchReason": "The farm purpose explicitly identifies beekeeping, apiculture or honey-product diversification.",
    "farmerGuidance": "MPKV recommends climate-resilient apiculture research, scientific beekeeping training and diversified honeybee products. Confirm local nectar flora, pesticide exposure, disease management, hive support, training and market demand before investment.",
    "sourceDetail": "Source recommendation 65 is an extension/research priority, not a guaranteed profit projection."
  },
  {
    "id": "mpkv-2026-soybean-seed-attribution",
    "sourceRecommendationNumber": 66,
    "title": "MPKV soybean variety seed attribution and adoption evidence",
    "kind": "research-evidence",
    "sourcePage": "PDF page 9",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "requiredPurposeTerms": [
      "seed traceability",
      "variety identification",
      "soybean seed sourcing"
    ],
    "applicability": "Soybean growers and seed systems where the identity of MPKV varieties must be verified.",
    "matchReason": "The query explicitly concerns MPKV soybean varieties, seed attribution or seed authenticity.",
    "farmerGuidance": "MPKV's study highlights adoption and seed-identification gaps for university-released soybean varieties, including the need for clear attribution on seed bags. Verify the exact variety name, breeder/source, lot and seed certification before purchase; study averages are not farm yield guarantees.",
    "sourceDetail": "Source recommendation 66 reports adoption/area observations for MPKV varieties and recommends clear university attribution on seed bags."
  },
  {
    "id": "mpkv-2026-rabi-oats-berseem-forage",
    "sourceRecommendationNumber": 67,
    "title": "Rabi oat and berseem forage technology demonstrations",
    "kind": "livestock",
    "sourcePage": "PDF page 9",
    "cropAliases": [
      "oat",
      "oats",
      "berseem",
      "fodder",
      "चारा",
      "जई",
      "बरसीम"
    ],
    "requiredSeason": [
      "rabi"
    ],
    "requiredPurposeTerms": [
      "fodder",
      "forage",
      "dairy feed",
      "livestock feed"
    ],
    "applicability": "Rabi fodder production for livestock farms in Maharashtra.",
    "matchReason": "Crop purpose is fodder/forage, season is Rabi and the crop is oat or berseem.",
    "farmerGuidance": "MPKV recommends its Oat and Berseem forage technology demonstrations for improved green-fodder availability and cost-efficient livestock feeding. Confirm local variety, sowing window, irrigation, fodder quality and animal-ration balance before adopting.",
    "sourceDetail": "Source recommendation 67 reports extension outcomes from fodder technology demonstrations and recommends Rabi Oat and Berseem technologies."
  },
  {
    "id": "mpkv-2026-goat-breeding-management",
    "sourceRecommendationNumber": 68,
    "title": "Goat breeding-buck selection and herd-management extension",
    "kind": "livestock",
    "sourcePage": "PDF page 9",
    "cropAliases": [
      "goat",
      "goatery",
      "शेळी",
      "बकरी"
    ],
    "requiredPurposeTerms": [
      "goat breeding",
      "goat genetic improvement",
      "goat management"
    ],
    "applicability": "Goat farmers seeking improved breeding-buck selection and management practices.",
    "matchReason": "The request concerns goat breeding or goat-herd genetic improvement.",
    "farmerGuidance": "MPKV reports positive livestock and livelihood outcomes from its goat-project breeding-buck and management practices. Confirm breed suitability, breeding records, health screening, biosecurity and local veterinary support before selecting breeding stock.",
    "sourceDetail": "Source recommendation 68 recommends scaling the Goat Project's breeding-buck and management practices."
  },
  {
    "id": "mpkv-2026-acid-lime-climate-smart",
    "sourceRecommendationNumber": 69,
    "title": "Climate-smart agriculture priorities for acid-lime growers",
    "kind": "extension",
    "sourcePage": "PDF page 9",
    "cropAliases": [
      "acid lime",
      "kagzi lime",
      "lime",
      "lemon",
      "नींबू",
      "कागदी लिंबू"
    ],
    "requiredPurposeTerms": [
      "climate smart agriculture",
      "climate risk",
      "acid lime extension"
    ],
    "applicability": "Acid-lime growers where extension support is needed for proactive nutrient and pest-risk management.",
    "matchReason": "Crop is acid lime and the query concerns climate-smart practice or extension support.",
    "farmerGuidance": "MPKV's study identifies lower proactive adoption of nutrient and pest/disease management among surveyed acid-lime growers, compared with more reactive extreme-weather responses. Use this as an extension-priority signal, not a crop prescription; combine with local climate risk and crop-stage assessment.",
    "sourceDetail": "Source recommendation 69 is a study of climate-smart practice adoption among acid-lime growers."
  },
  {
    "id": "mpkv-2026-soybean-market-parity",
    "sourceRecommendationNumber": 70,
    "title": "Soybean farm-harvest price and input-cost parity resilience",
    "kind": "market-intelligence",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "requiredPurposeTerms": [
      "soybean economics",
      "farm price",
      "input cost",
      "msp",
      "market parity"
    ],
    "applicability": "Soybean growers and FPOs evaluating farm-harvest prices against input-cost changes.",
    "matchReason": "Crop is soybean and the query concerns farm economics, market prices or MSP.",
    "farmerGuidance": "MPKV highlights the squeeze on soybean farmer purchasing power when farm-harvest prices do not keep pace with input prices. Use current mandi prices, cost of cultivation and official MSP data for decisions; this 2026 recommendation does not establish today's price or guarantee margins.",
    "sourceDetail": "Source recommendation 70 recommends cost-effective technologies, MSP implementation and stronger price-support mechanisms."
  },
  {
    "id": "mpkv-2026-mango-processing-clusters",
    "sourceRecommendationNumber": 71,
    "title": "Mango pulp processing clusters and backward linkages",
    "kind": "agri-enterprise",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "mango",
      "आंबा",
      "आम"
    ],
    "requiredPurposeTerms": [
      "mango processing",
      "pulp processing",
      "food processing cluster",
      "value addition"
    ],
    "applicability": "Mango growers, FPOs and processors planning pulp processing and market-linked value addition in Maharashtra.",
    "matchReason": "Crop is mango and the farm purpose concerns pulp processing or value-addition clusters.",
    "farmerGuidance": "MPKV recommends dedicated mango-processing clusters with stronger backward linkages to improve export competitiveness and supply consistency. Before investment, assess seasonal raw-fruit sourcing, processing capacity, cold chain, food-safety certification, buyer contracts and working capital.",
    "sourceDetail": "Source recommendation 71 is a state-level recommendation for mango pulp processing clusters."
  },
  {
    "id": "mpkv-2026-sorghum-pearlmillet-sale-window",
    "sourceRecommendationNumber": 72,
    "title": "Historical market-window analysis for sorghum and pearl millet",
    "kind": "market-intelligence",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "sorghum",
      "jowar",
      "ज्वारी",
      "pearl millet",
      "bajra",
      "बाजरी",
      "बाजरा"
    ],
    "requiredSeason": [
      "rabi",
      "kharif"
    ],
    "requiredPurposeTerms": [
      "market timing",
      "sale timing",
      "price forecast",
      "mandi price"
    ],
    "applicability": "Sorghum and pearl-millet growers in Maharashtra reviewing seasonal historical price patterns.",
    "matchReason": "Crop is sorghum or pearl millet and the request concerns sale timing or historical market trends.",
    "farmerGuidance": "MPKV's 20-year historical analysis identifies seasonal price windows that were stronger in selected Maharashtra markets. Treat this as historical evidence only; check current mandi arrivals, local demand, quality, storage costs and live prices before deciding when to sell.",
    "sourceDetail": "Source recommendation 72 reports seasonal price peaks based on ARIMA analysis of 2004-05 to 2024-25 data; not a live forecast."
  },
  {
    "id": "mpkv-2026-rabi-sorghum-variety-economic",
    "sourceRecommendationNumber": 73,
    "title": "Economic impact evidence for MPKV Rabi sorghum varieties",
    "kind": "research-evidence",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "sorghum",
      "jowar",
      "ज्वारी"
    ],
    "requiredSeason": [
      "rabi"
    ],
    "applicability": "Rabi sorghum growers assessing MPKV Phule Vasudha, Phule Revati and Phule Suchitra varieties.",
    "matchReason": "Crop is Rabi sorghum and the farmer asks about these named MPKV varieties or their economic impact.",
    "farmerGuidance": "MPKV reports long-run economic returns from its Rabi sorghum varieties and recommends continued research and extension investment. Verify seed identity, local zone suitability, maturity and current availability; historical returns are not individual-farm guarantees.",
    "sourceDetail": "Source recommendation 73 reports aggregated economic returns over 16 years for Phule Vasudha, Phule Revati and Phule Suchitra."
  },
  {
    "id": "mpkv-2026-soybean-variety-economic",
    "sourceRecommendationNumber": 74,
    "title": "Economic impact evidence for MPKV Phule Sangam and Phule Kimaya soybean",
    "kind": "research-evidence",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "applicability": "Soybean seed selection and university-variety adoption research.",
    "matchReason": "Crop is soybean and the query asks specifically about Phule Sangam or Phule Kimaya.",
    "farmerGuidance": "MPKV reports historical economic contributions from Phule Sangam and Phule Kimaya soybean varieties. Verify seed authentication and local suitability; aggregated historic returns should not be interpreted as predicted yield or price for a new farm.",
    "sourceDetail": "Source recommendation 74 reports aggregated gross/net returns for Phule Sangam and Phule Kimaya over separate historical periods."
  },
  {
    "id": "mpkv-2026-cereal-production-planning",
    "sourceRecommendationNumber": 75,
    "title": "Long-term cereal production and region-specific crop-planning evidence",
    "kind": "extension",
    "sourcePage": "PDF page 10",
    "cropAliases": [
      "paddy",
      "rice",
      "wheat",
      "sorghum",
      "jowar",
      "धान",
      "भात",
      "गहू",
      "ज्वारी"
    ],
    "requiredPurposeTerms": [
      "crop planning",
      "cereal production",
      "foodgrain planning"
    ],
    "applicability": "State and regional crop-planning or extension programmes for rice, wheat and sorghum.",
    "matchReason": "Request concerns long-term crop planning or cereal production strategy.",
    "farmerGuidance": "MPKV presents long-term foodgrain-demand projections and recommends region-specific crop planning and productivity improvement. These projections are scenario evidence, not an instruction for an individual farmer to switch crops; local suitability, water availability, demand and market risk remain decisive.",
    "sourceDetail": "Source recommendation 75 projects long-term cereal supply gaps using ARIMA-based estimates to 2050."
  },
  {
    "id": "mpkv-2026-banana-chips-powder",
    "sourceRecommendationNumber": 76,
    "title": "Banana chips and banana-powder value addition",
    "kind": "value-addition",
    "sourcePage": "PDF page 11",
    "cropAliases": [
      "banana",
      "केळी",
      "केला"
    ],
    "requiredPurposeTerms": [
      "banana chips",
      "banana powder",
      "banana processing",
      "value addition"
    ],
    "applicability": "Banana growers, FPOs and processors exploring value-added products rather than selling only raw bananas.",
    "matchReason": "Crop is banana and the purpose explicitly concerns chips, powder or processing.",
    "farmerGuidance": "MPKV identifies banana chips and banana powder as value-added products with stronger incremental benefit-cost ratios in its study. Validate raw-material quality, processing yield, oil management, packaging, shelf life, FSSAI requirements, buyer demand and full unit economics before investment.",
    "sourceDetail": "Source recommendation 76 reports incremental benefit-cost ratios for banana chips and banana powder. These are study outcomes, not guaranteed profitability."
  },
  {
    "id": "mpkv-2026-western-maharashtra-beekeeping",
    "sourceRecommendationNumber": 77,
    "title": "Stationary scientific beekeeping unit in Western Maharashtra",
    "kind": "agri-enterprise",
    "sourcePage": "PDF page 11",
    "cropAliases": [
      "beekeeping",
      "apiculture",
      "honeybee",
      "मधमाशी",
      "मध"
    ],
    "requiredPurposeTerms": [
      "honey production",
      "beekeeping enterprise",
      "apiary"
    ],
    "requiredDistricts": [
      "western maharashtra",
      "ahilyanagar",
      "ahmednagar",
      "dhule",
      "jalgaon",
      "nashik",
      "pune",
      "satara",
      "solapur",
      "sangli",
      "kolhapur"
    ],
    "applicability": "Households in forest-adjacent parts of Western Maharashtra considering commercial scientific beekeeping.",
    "matchReason": "The request concerns beekeeping/honey production and farm location falls in Western Maharashtra.",
    "farmerGuidance": "MPKV reports a stationary scientific beekeeping enterprise as economically viable in forest-adjacent Western Maharashtra. Confirm forage calendar, pesticide exposure, hive management, bee health, training, local permissions and reliable buyers before investing.",
    "sourceDetail": "Source recommendation 77 describes a stationary unit with 21 Apis cerana indica hives and its reported 2024-25 economic outcome."
  },
  {
    "id": "mpkv-2026-cotton-jassid-resistance-donors",
    "sourceRecommendationNumber": 78,
    "title": "Cotton jassid-resistant genotypes as breeding donors",
    "kind": "research-evidence",
    "sourcePage": "PDF page 11",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredPurposeTerms": [
      "jassid resistance",
      "cotton breeding",
      "resistant donor"
    ],
    "applicability": "Cotton breeding, research and extension discussions about jassid-resistance sources.",
    "matchReason": "The request specifically asks about cotton jassid resistance or named breeding donor genotypes.",
    "farmerGuidance": "MPKV identifies AKH 2013-3 and RAH 1076 as resistant donors for jassid in breeding research. These are donor genotypes, not automatically released commercial varieties; farmers should not purchase or plant them as a released cultivar without official seed-release confirmation.",
    "sourceDetail": "Source recommendation 78 identifies the genotypes as resistant donors for jassid."
  }
];

const ENTRIES: MpkvEntry[] = RAW_ENTRIES.map((entry) => ({
  ...entry,
  sourceLabel: SOURCE_LABEL,
  sourceUrl: SOURCE_URL,
  releaseYear: 2026 as const,
  verificationStatus: SOURCE_NOTE,
}));

function normalize(value: string): string {
  return value.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim().replace(/\s+/g, " ");
}
function includesAny(haystack: string, values: string[]): boolean {
  return values.some((value) => haystack.includes(normalize(value)));
}
function includesAll(haystack: string, values: string[]): boolean {
  return values.every((value) => haystack.includes(normalize(value)));
}
function isMaharashtraLocation(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("maharashtra") || normalized.includes("western maharashtra") || includesAny(normalized, MAHARASHTRA_DISTRICTS);
}
function isWesternMaharashtra(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("western maharashtra") || includesAny(normalized, WESTERN_MAHARASHTRA_DISTRICTS);
}

function matchesEntry(entry: MpkvEntry, input: Mpkv2026FarmInput): boolean {
  const crop=normalize(input.crop);
  const soil=normalize(input.soilType ?? "");
  const season=normalize(input.season ?? "");
  const sequence=normalize(input.cropSequence ?? "");
  const purpose=normalize(input.cropPurpose ?? "");
  const stage=normalize(input.cropStage ?? "");
  const irrigation=normalize(input.irrigationMethod ?? "");
  const system=normalize(input.productionSystem ?? "");
  const location=normalize(input.location);
  if (!includesAny(crop,entry.cropAliases)) return false;
  if (!isMaharashtraLocation(input.location)) return false;
  if (entry.requiredDistricts?.length && !includesAny(location,entry.requiredDistricts)) return false;
  if (entry.requiredDistricts?.some((district)=>WESTERN_MAHARASHTRA_DISTRICTS.includes(district)) && !isWesternMaharashtra(input.location)) return false;
  if (entry.requiredSoilTerms?.length && !includesAny(soil,entry.requiredSoilTerms)) return false;
  if (entry.requiredSeason?.length && !includesAny(season,entry.requiredSeason)) return false;
  if (entry.requiredSequenceTerms?.length && !includesAll(sequence,entry.requiredSequenceTerms)) return false;
  if (entry.requiredSequenceAny?.length && !includesAny(sequence,entry.requiredSequenceAny)) return false;
  if (entry.requiredPurposeTerms?.length && !includesAny(purpose,entry.requiredPurposeTerms)) return false;
  if (entry.requiredStageTerms?.length && !includesAny(stage,entry.requiredStageTerms)) return false;
  if (entry.requiredIrrigation?.length && !includesAny(irrigation,entry.requiredIrrigation)) return false;
  if (entry.requiredProductionSystems?.length && !includesAny(system,entry.requiredProductionSystems)) return false;
  return true;
}

export function buildMpkv2026Context(input: Mpkv2026FarmInput): {
  promptContext: string;
  matchedRecommendations: Mpkv2026Reference[];
} {
  const matched=ENTRIES.filter((entry)=>matchesEntry(entry,input));
  const matchedRecommendations=matched.map((entry)=>({
    id:entry.id,title:entry.title,kind:entry.kind,applicability:entry.applicability,
    matchReason:entry.matchReason,sourceLabel:entry.sourceLabel,sourceUrl:entry.sourceUrl,
    releaseYear:entry.releaseYear,sourceRecommendationNumber:entry.sourceRecommendationNumber,
    sourcePage:entry.sourcePage,verificationStatus:entry.verificationStatus
  }));
  if(!matched.length) return {
    promptContext:"MPKV Rahuri 2026 check: no indexed recommendation matched all supplied crop, location, season, soil, crop-stage and purpose conditions. Do not invent a match or claim MPKV support.",
    matchedRecommendations
  };
  const records=matched.map((entry)=>[
    "- "+entry.title+" ("+entry.kind+")",
    "Applicability: "+entry.applicability,
    "Why matched: "+entry.matchReason,
    "Evidence summary: "+entry.farmerGuidance,
    "Source: "+SOURCE_URL+" (recommendation "+entry.sourceRecommendationNumber+", "+entry.sourcePage+")"
  ].join("\n"));
  return {
    promptContext:[
      "MPKV RAHURI — 2026 RESEARCH RECOMMENDATIONS:",
      "Only the records below match the supplied farmer and farm details:",
      ...records,
      SOURCE_NOTE,
      "Do not include exact fertilizer quantities, pesticide/herbicide doses, spray intervals, formulation concentrations or drone flight settings from this context in a farmer-facing answer. These require deterministic validation, current registration/label checks and local agronomic verification.",
      "Zone-specific recommendations must not be generalized outside their stated district/zone.",
      "Research yield, price or benefit-cost outcomes are historical study evidence, not guarantees.",
      "Variety breeding donors and research isolates must not be presented as released or commercially registered products."
    ].join("\n\n"),
    matchedRecommendations
  };
}

export const MPKV_2026_SOURCE_URL=SOURCE_URL;
export const MPKV_2026_OFFICIAL_NUMBERED_RECOMMENDATION_COUNT=78;
export const MPKV_2026_INDEXED_RECORD_COUNT=ENTRIES.length;
const INDEXED_RECOMMENDATION_NUMBERS = new Set(ENTRIES.map((entry) => entry.sourceRecommendationNumber));
export const MPKV_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT = INDEXED_RECOMMENDATION_NUMBERS.size;
export const MPKV_2026_MISSING_RECOMMENDATION_NUMBERS = Array.from(
  { length: MPKV_2026_OFFICIAL_NUMBERED_RECOMMENDATION_COUNT },
  (_, index) => index + 1,
).filter((number) => !INDEXED_RECOMMENDATION_NUMBERS.has(number));
