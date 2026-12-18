/**
 * PDKV Akola — Joint AGRESCO 2026 (Research recommendations 2025-26).
 *
 * Official source:
 * https://www.pdkv.ac.in/Circulars/Recom-2026Marathi.pdf
 * Official year-wise index:
 * https://www.pdkv.ac.in/?page_id=124
 *
 * The PDF states that PDKV's recommendations were approved at the 54th Joint
 * Agricultural Research and Development Committee held 8–11 Sep 2025 at
 * DBSKKV, Dapoli. It lists released crop varieties and 76 crop-production
 * technology recommendations.
 *
 * This module indexes seven released-variety records plus all 76 numbered
 * recommendations from the official crop-production technology list. The
 * numbered records include agronomy, crop protection, horticulture, livestock,
 * post-harvest, farm machinery, value addition and extension/enterprise studies.
 * The 76 numbered recommendations are distinct from the separately released
 * varieties and the separate 10 farm-implement/machinery releases.
 *
 * Safety/data policy:
 * - Match recommendations only against explicit crop, district, season,
 *   irrigation, soil and/or crop-sequence constraints in the record.
 * - Keep the verbatim/source-specific numeric prescription in sourceDetail
 *   for later deterministic-engine and agronomist validation.
 * - Do not send numeric doses, spray concentrations, herbicide directions or
 *   pesticide instructions to the farmer-facing LLM from this module.
 * - Do not use varietal yield potential as a guaranteed farm yield.
 */

export type PdkvAgresco2026FarmInput = {
  crop: string;
  cropStage: string;
  soilType: string;
  irrigationMethod: string;
  location: string;
  season?: string;
  cropSequence?: string;
  productionSystem?: string;
  cropPurpose?: string;
};

export type PdkvAgresco2026Reference = {
  id: string;
  title: string;
  kind: "variety" | "crop-practice" | "nutrient-management" | "cropping-system" | "post-harvest" | "livestock" | "value-addition" | "farm-machinery" | "agri-enterprise" | "research-evidence";
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  approvalYear: 2026;
  researchSeason: "2025-26";
  sourcePage: string;
  sourceRecommendationNumber?: number;
  verificationStatus: string;
};

type PdkvAgresco2026Entry = PdkvAgresco2026Reference & {
  cropAliases: string[];
  requiredDistricts?: string[];
  requiredIrrigation?: string[];
  requiredSoilTerms?: string[];
  requiredSeason?: string[];
  requiredSequenceTerms?: string[];
  requiredStageTerms?: string[];
  requiredLocationTerms?: string[];
  requiredProductionSystems?: string[];
  requiredPurposeTerms?: string[];
  sowingWindow?: { startMonth: number; startDay: number; endMonth: number; endDay: number };
  farmerGuidance: string;
  sourceDetail: string;
};

const SOURCE_URL = "https://www.pdkv.ac.in/Circulars/Recom-2026Marathi.pdf";
const SOURCE_LABEL = "PDKV Joint AGRESCO 2026 — Research Recommendations 2025-26";
const SOURCE_VERIFICATION = "Official PDKV PDF; approved at 54th Joint AGRESCO, 8–11 September 2025. Recommendation wording and field applicability must be checked before exact input prescriptions.";
const VIDARBHA_DISTRICTS = [
  "akola", "amravati", "buldana", "buldhana", "washim", "yavatmal",
  "wardha", "nagpur", "bhandara", "gondia", "gondiya", "chandrapur", "gadchiroli",
];
const CENTRAL_ZONE_DISTRICTS = VIDARBHA_DISTRICTS;

const ENTRIES: PdkvAgresco2026Entry[] = [
  {
    id: "pdkv-2026-soybean-variety-ekvira",
    title: "Soybean variety PDKV Ekvira (MMS 2022-1)",
    kind: "variety",
    applicability: "Kharif soybean in Maharashtra.",
    matchReason: "The selected crop is soybean, the season is Kharif, and the farm is in Maharashtra.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 1",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["soybean", "soyabean", "सोयाबीन"],
    requiredSeason: ["kharif", "monsoon"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Ekvira (MMS 2022-1) as a released soybean variety for Kharif cultivation in Maharashtra. The document reports a 92–94 day maturity period and moderate resistance to certain listed diseases and pests. Check seed availability, local suitability and the current seed label before selection.",
    sourceDetail: "Reported yield potential: 3,392 kg/ha; maturity 92–94 days (average 93); moderately resistant to root rot, yellow mosaic, Alternaria blight and anthracnose, and moderately resistant to stem fly and girdle beetle. Yield potential is not a guaranteed farm yield.",
  },
  {
    id: "pdkv-2026-safflower-variety-yewla",
    title: "Safflower variety PDKV Yeola (AKDS 346)",
    kind: "variety",
    applicability: "Safflower variety released by PDKV; local district and season suitability must be confirmed with the current package of practices.",
    matchReason: "The selected crop is safflower and the variety is listed in PDKV's 2025-26 research recommendations.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 1",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["safflower", "kardi", "करडी", "करडई"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Yeola (AKDS 346) safflower with oil-content and maturity characteristics. Confirm the sowing window, seed source and district-specific suitability before choosing it.",
    sourceDetail: "Reported seed yield 14–16 quintals/ha; yield potential 20–21 quintals/ha; oil content 35–37%; medium-to-late maturity 130–135 days. Resistance/tolerance features are listed in the original Marathi PDF.",
  },
  {
    id: "pdkv-2026-nagpur-orange-variety-nagpur-king",
    title: "Nagpur orange variety PDKV Nagpur King (KNR-19)",
    kind: "variety",
    applicability: "Nagpur orange orchards; confirm the local mandarin type and orchard suitability.",
    matchReason: "The selected crop is Nagpur orange/citrus and the farm location identifies the Nagpur orange production context.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 2",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["nagpur orange", "orange", "mandarin", "citrus", "संत्रा", "नागपुरी संत्रा"],
    requiredLocationTerms: ["nagpur"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Nagpur King (KNR-19) for Nagpur orange, with fruit-size and quality traits. Confirm that the farm's citrus type and local growing conditions match before selecting planting material.",
    sourceDetail: "The source reports large, thin-peel, seedless fruit, juice content 48.08%, soluble solids 9.6°B and reported yield 37.44 tonnes/ha. The source's comparison wording should be checked before using any comparative claim.",
  },
  {
    id: "pdkv-2026-ajwain-variety-sugandha",
    title: "Ajwain variety PDKV Sugandha (AJ-11)",
    kind: "variety",
    applicability: "Ajwain cultivation in the Vidarbha region.",
    matchReason: "The selected crop is ajwain and the farm district is within Vidarbha.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 2",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["ajwain", "owa", "omam", "ओवा", "अजवाइन"],
    requiredDistricts: VIDARBHA_DISTRICTS,
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document recommends PDKV Sugandha (AJ-11) for cultivation in Vidarbha. Check local seed availability and the current crop package before purchase.",
    sourceDetail: "Reported seed yield 11.18 quintals/ha and maturity about 141.2 days.",
  },
  {
    id: "pdkv-2026-turmeric-variety-rakshita",
    title: "Turmeric variety PDKV Rakshita (TAT-14)",
    kind: "variety",
    applicability: "Turmeric cultivation; confirm suitability for the farm's local turmeric production zone.",
    matchReason: "The selected crop is turmeric and the farm is within PDKV's Maharashtra jurisdiction.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 2",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["turmeric", "haldi", "हळद", "हल्दी"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Rakshita (TAT-14) turmeric for cultivation. The source reports a 250–260 day maturity period and curcumin content of 6.2–6.5%. Verify seed rhizome availability and local suitability.",
    sourceDetail: "Reported yield potential 335–350 quintals/ha; curcumin 6.2–6.5%; maturity 250–260 days; moderately resistant to leaf blight.",
  },
  {
    id: "pdkv-2026-barnyard-millet-variety-srivalli",
    title: "Barnyard millet variety PDKV Srivalli (BUBM-18)",
    kind: "variety",
    applicability: "Kharif barnyard millet in Maharashtra.",
    matchReason: "The selected crop is barnyard millet/bhagar and the season is Kharif in Maharashtra.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 3",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["barnyard millet", "bhagar", "sawa", "भगर", "सावा"],
    requiredSeason: ["kharif", "monsoon"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Srivalli (BUBM-18) barnyard millet for Kharif cultivation in Maharashtra. The source reports an early maturity period of about 87 days and tolerance to listed diseases and pests.",
    sourceDetail: "Reported grain yield in source: 38.3 kg/ha as printed; the unit/value appears unusual and must be checked against the PDF table before any yield display. Maturity 87 days; recommended for Kharif in Maharashtra, Andhra Pradesh, Karnataka, Tamil Nadu and Uttar Pradesh.",
  },
  {
    id: "pdkv-2026-cotton-hybrid-akhh-2022-2",
    title: "Cotton hybrid AKHH-2022-2 BT",
    kind: "variety",
    applicability: "Rainfed cotton in the central zone, explicitly including Maharashtra, Madhya Pradesh, Gujarat and southern Rajasthan.",
    matchReason: "The selected crop is cotton, the field is rainfed and the farm is in Maharashtra's central-zone context.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 3",
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    requiredIrrigation: ["rainfed"],
    requiredDistricts: CENTRAL_ZONE_DISTRICTS,
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists cotton hybrid AKHH-2022-2 BT for rainfed conditions in the central zone, including Maharashtra. It is described as earlier maturing than the paired hybrid. Confirm the exact notified hybrid, seed label and local availability before purchase.",
    sourceDetail: "The source reports 145–155 day duration, average yield 2,575 kg/ha, 36.23% ginning outturn and 28.6 mm fibre length. Not a guaranteed farm yield.",
  },
  {
    id: "pdkv-2026-summer-sorghum-varieties",
    title: "Summer sorghum varieties Bhagyalakshmi-296 and PDKV Kranti",
    kind: "variety",
    applicability: "Summer sorghum cultivation.",
    matchReason: "The selected crop is sorghum/jowar and the season is explicitly Summer.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 7–8",
    sourceRecommendationNumber: 11,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["sorghum", "jowar", "ज्वारी", "ज्वार"],
    requiredSeason: ["summer"],
    requiredDistricts: VIDARBHA_DISTRICTS,
    farmerGuidance: "PDKV's Joint AGRESCO 2026 crop-production section recommends Bhagyalakshmi-296 and PDKV Kranti varieties for summer sorghum. Confirm the variety's local release/seed availability and water suitability before selection.",
    sourceDetail: "The original recommendation refers to summer sorghum and names Bhagyalakshmi-296 and PDKV Kranti.",
  },
  {
    id: "pdkv-2026-mustard-kartik-late-sowing",
    title: "Late-sown mustard variety PDKV Kartik (ACN-2379)",
    kind: "variety",
    applicability: "Late-sown mustard in Vidarbha, with the source stating sowing up to 30 November.",
    matchReason: "The selected crop is mustard, the farm is in Vidarbha and the date falls within the stated late-sowing window.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 7",
    sourceRecommendationNumber: 2,
    verificationStatus: "Official PDKV PDF; stated sowing cut-off is 30 November. The document's season-year is 2025-26, so do not carry the calendar date into a later season without current verification.",
    cropAliases: ["mustard", "rai", "sarson", "मोहरी", "सरसों"],
    requiredDistricts: VIDARBHA_DISTRICTS,
    requiredSeason: ["rabi", "winter"],
    sowingWindow: { startMonth: 11, startDay: 1, endMonth: 11, endDay: 30 },
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document lists PDKV Kartik (ACN-2379) for late sowing of mustard in Vidarbha up to 30 November. This is a date-limited 2025-26 research recommendation; check the current season's university advisory before using it in another year.",
    sourceDetail: "Source recommendation: sow PDKV Kartik (ACN-2379) mustard in Vidarbha up to 30 November for late sowing.",
  },
  {
    id: "pdkv-2026-soybean-chitosan-copper-nano",
    title: "Soybean growth practice — chitosan copper nano compound",
    kind: "crop-practice",
    applicability: "Soybean, at the specified post-sowing growth stages.",
    matchReason: "The selected crop is soybean.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 7",
    sourceRecommendationNumber: 1,
    verificationStatus: "Official PDKV research recommendation; product identity, label, local registration and suitability require independent verification before farmer-facing use.",
    cropAliases: ["soybean", "soyabean", "सोयाबीन"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a soybean growth practice using a chitosan-copper nano compound at specified post-sowing stages. Do not apply any product until its exact identity, approved label and local agronomist guidance are verified.",
    sourceDetail: "The source lists chitosan copper nano compound at 125 ppm sprays 30 and 50 days after sowing.",
  },
  {
    id: "pdkv-2026-rainfed-cotton-spacing-pruning",
    title: "Rainfed short-duration BT cotton — spacing and canopy management",
    kind: "crop-practice",
    applicability: "Short-duration rainfed BT cotton under medium-density planting.",
    matchReason: "The selected crop is cotton, irrigation is rainfed and the practice is explicitly for short-duration BT cotton.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 7",
    sourceRecommendationNumber: 4,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    requiredIrrigation: ["rainfed"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a spacing and canopy-management practice for short-duration rainfed BT cotton. It should not be generalized to other hybrids or irrigated cotton; confirm the hybrid, field layout and local package before use.",
    sourceDetail: "Source practice: 90 × 30 cm spacing; remove monopodial branches at 45 days after sowing and top the plant at 100 cm height.",
  },
  {
    id: "pdkv-2026-mustard-seed-rate",
    title: "Mustard seed-rate research recommendation",
    kind: "crop-practice",
    applicability: "Mustard cultivation in the PDKV recommendation context.",
    matchReason: "The selected crop is mustard.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 7,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["mustard", "rai", "sarson", "मोहरी", "सरसों"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a crop-specific mustard seed-rate recommendation. Confirm seed size, variety, sowing method and the current package of practices before calculating a farm quantity.",
    sourceDetail: "The source states 3.0 kg seed/ha for higher mustard yield and economic returns.",
  },
  {
    id: "pdkv-2026-hybrid-maize-spacing-nutrition",
    title: "Hybrid maize paired-row planting and nutrient management",
    kind: "nutrient-management",
    applicability: "Hybrid maize under the planting arrangement described by PDKV.",
    matchReason: "The selected crop is hybrid maize.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 8,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["maize", "corn", "मका", "मक्का"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a paired-row planting and nutrient-management recommendation for hybrid maize. Match the hybrid, soil test, irrigation and planting arrangement before any fertilizer schedule is calculated.",
    sourceDetail: "The source gives paired rows 45-90-45 × 20 cm, 5 tonnes FYM/ha and 150:75:75 kg N:P:K per ha as printed in the Marathi document. Confirm the phosphorus/potassium nutrient basis before calculator use.",
  },
  {
    id: "pdkv-2026-sunflower-nutrient-management",
    title: "Sunflower nutrient and micronutrient management",
    kind: "nutrient-management",
    applicability: "Sunflower under the crop-production conditions described by PDKV.",
    matchReason: "The selected crop is sunflower.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 9,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["sunflower", "सूर्यफूल", "सूरजमुखी"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a sunflower nutrient-management practice with organic manure and foliar micronutrients at defined crop stages. Check the soil-test report, product labels and current local package before deciding quantities.",
    sourceDetail: "The source lists 100% recommended fertilizer dose (80:60:30 kg N:P:K/ha, as printed) plus FYM 5 t/ha, and 0.25% Zn-EDTA, 0.25% Fe-EDTA and 0.2% borax sprays at 35 and 55 days after sowing. Confirm the nutrient basis and local product labels before calculator use.",
  },
  {
    id: "pdkv-2026-soybean-bbf",
    title: "Soybean BBF sowing method",
    kind: "crop-practice",
    applicability: "Soybean where broad-bed-and-furrow planting is suitable for the field.",
    matchReason: "The selected crop is soybean.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 10,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["soybean", "soyabean", "सोयाबीन"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document recommends broad-bed-and-furrow (BBF) sowing for soybean. Confirm slope, soil texture, rainfall drainage and suitable implement availability before choosing BBF for a specific field.",
    sourceDetail: "The source recommends sowing soybean with a hand-operated seed drill using the broad-bed-and-furrow (BBF) system.",
  },
  {
    id: "pdkv-2026-organic-chickpea-sorghum-sequence",
    title: "Organic chickpea–sorghum nutrient management",
    kind: "cropping-system",
    applicability: "Organic farming in a confirmed chickpea–sorghum crop sequence.",
    matchReason: "Both chickpea and sorghum are present in the stated crop sequence and the farm is managed organically.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 12,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["chickpea", "gram", "harbhara", "हरभरा", "sorghum", "jowar", "ज्वारी"],
    requiredSequenceTerms: ["chickpea", "sorghum"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes an organic nutrient-management practice for a chickpea–sorghum sequence using microbial seed treatments and organic nutrient sources. It must not be applied to a single crop or a non-organic production system.",
    sourceDetail: "The source recommends Azospirillum and phosphate-solubilizing bacterial seed treatments (25 g/kg seed each) and supplying 50% of the recommended nitrogen through FYM (8.5 t/ha) and vermicompost (3 t/ha).",
  },
  {
    id: "pdkv-2026-rainfed-soybean-chickpea-sequence",
    title: "Rainfed soybean–chickpea cropping system using BBF",
    kind: "cropping-system",
    applicability: "Rainfed soybean–chickpea sequence.",
    matchReason: "Both soybean and chickpea are present in the stated sequence and irrigation is rainfed.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 13,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["soybean", "soyabean", "सोयाबीन", "chickpea", "gram", "harbhara", "हरभरा"],
    requiredIrrigation: ["rainfed"],
    requiredSequenceTerms: ["soybean", "chickpea"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document recommends a broad-bed-and-furrow soybean–chickpea sequence under rainfed conditions. This is a cropping-system recommendation, not a stand-alone crop recommendation.",
    sourceDetail: "The source recommends soybean–chickpea cropping in a broad-bed-and-furrow system under rainfed agriculture.",
  },
  {
    id: "pdkv-2026-linseed-nutrient-management",
    title: "Linseed nutrient management with vermicompost",
    kind: "nutrient-management",
    applicability: "Linseed under the PDKV crop-production conditions.",
    matchReason: "The selected crop is linseed.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 8",
    sourceRecommendationNumber: 16,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["linseed", "alsi", "अंबाडी", "जवस"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a linseed nutrient-management practice combining a reduced mineral nutrient dose with vermicompost. Verify the locally applicable recommended dose and soil-test result before calculating actual quantities.",
    sourceDetail: "The source lists 75% of the recommended nutrient dose (30:15:15 kg N:P:K/ha, as printed) plus 750 kg vermicompost/ha. Confirm the phosphorus/potassium nutrient basis before calculator use.",
  },
  {
    id: "pdkv-2026-mustard-nutrient-management",
    title: "Mustard NPK and sulphur management",
    kind: "nutrient-management",
    applicability: "Mustard crop where the PDKV nutrient-management practice applies.",
    matchReason: "The selected crop is mustard.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 9",
    sourceRecommendationNumber: 18,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["mustard", "rai", "sarson", "मोहरी", "सरसों"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a mustard nutrient-management practice with split nitrogen and sulphur. Validate the current soil test and the current package of practices before choosing fertilizer products or quantities.",
    sourceDetail: "The source recommends 80:40:0 kg N:P:K/ha as printed, plus 30 kg sulphur/ha; half the nitrogen at sowing and half 30 days after sowing, with sulphur at sowing. Confirm the phosphorus/potassium nutrient basis before calculator use.",
  },
  {
    id: "pdkv-2026-rainfed-cotton-potassium-schoenite",
    title: "Rainfed BT cotton supplementary potassium nutrition",
    kind: "nutrient-management",
    applicability: "Rainfed BT cotton with the basal nutrient practice described by PDKV.",
    matchReason: "The selected crop is BT cotton and irrigation is rainfed.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 9",
    sourceRecommendationNumber: 21,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    requiredIrrigation: ["rainfed"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes supplementary potassium nutrition for rainfed BT cotton at defined post-sowing stages. The source's full basal and foliar schedule must be checked against the current hybrid-specific package and soil test before any input quantity is used.",
    sourceDetail: "The source lists basal N:P2O5:K2O 10:45:45 kg/ha + FYM 5 t/ha and potassium schoenite 1.5% foliar sprays 60 and 80 days after sowing.",
  },
  {
    id: "pdkv-2026-vegetable-chilli-fertigation",
    title: "Bhivapuri chilli spacing, silver mulch and fertigation",
    kind: "nutrient-management",
    applicability: "Bhivapuri local chilli variety under drip fertigation and silver plastic mulch.",
    matchReason: "The selected crop is Bhivapuri chilli and the irrigation system is drip.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 10",
    sourceRecommendationNumber: 28,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["chilli", "chili", "mirchi", "मिरची", "मिर्च"],
    requiredIrrigation: ["drip"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a specific Bhivapuri local chilli system using silver mulch, defined spacing and split drip fertigation. Do not generalize it to other chilli varieties or irrigation systems.",
    sourceDetail: "The source specifies Bhivapuri local chilli, 60 × 45 cm spacing, 30-micron silver polyethylene mulch and 100:50:50 kg N:P2O5:K2O/ha in 20 equal fertigation splits.",
  },
  {
    id: "pdkv-2026-organic-bottle-gourd",
    title: "Organic bottle-gourd nutrient management",
    kind: "nutrient-management",
    applicability: "Bottle gourd under organic cultivation.",
    matchReason: "The selected crop is bottle gourd and the production system is organic.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 10",
    sourceRecommendationNumber: 30,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["bottle gourd", "lauki", "dudhi", "दुधी भोपळा", "लौकी"],
    requiredProductionSystems: ["organic"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes an organic nutrient-source recommendation for bottle gourd using vermicompost and farmyard manure. Confirm the organic production plan and field nutrient status before calculating quantities.",
    sourceDetail: "The source recommends vermicompost 4 t/ha plus FYM 8 t/ha.",
  },
  {
    id: "pdkv-2026-vegetable-cowpea-seed-production",
    title: "Vegetable cowpea seed-production nutrient management",
    kind: "nutrient-management",
    applicability: "Vegetable cowpea grown for seed production.",
    matchReason: "The selected crop is vegetable cowpea and the production purpose is seed production.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 10",
    sourceRecommendationNumber: 31,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["vegetable cowpea", "cowpea", "chawli", "चवळी"],
    requiredPurposeTerms: ["seed production"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a nutrient-management practice specifically for vegetable cowpea seed production. Do not apply it automatically to green-pod production; confirm the crop's purpose and soil-test status.",
    sourceDetail: "The source lists 50:65:30 kg N:P2O5:K2O/ha, with half nitrogen, full phosphorus and potassium at sowing, and remaining half nitrogen 30 days after sowing.",
  },
  {
    id: "pdkv-2026-aster-seed-production",
    title: "Aster seed-production nutrient management",
    kind: "nutrient-management",
    applicability: "Aster grown for seed production.",
    matchReason: "The selected crop is aster and the farmer confirms seed production.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 10",
    sourceRecommendationNumber: 33,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["aster", "आस्टर"],
    requiredStageTerms: ["seed production"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes an aster seed-production nutrient schedule with split nitrogen. Confirm that the crop is being grown for seed, not cut flowers, before using the research reference.",
    sourceDetail: "The source lists 110:60:50 kg N:P2O5:K2O/ha, half nitrogen plus full phosphorus and potassium at transplanting, and the remaining nitrogen at bud initiation.",
  },
  {
    id: "pdkv-2026-lemongrass-nutrient-management",
    title: "Lemongrass nutrient management and post-harvest practice",
    kind: "nutrient-management",
    applicability: "Lemongrass production under repeated harvests.",
    matchReason: "The selected crop is lemongrass.",
    sourceLabel: SOURCE_LABEL,
    sourceUrl: SOURCE_URL,
    approvalYear: 2026,
    researchSeason: "2025-26",
    sourcePage: "PDF page 10",
    sourceRecommendationNumber: 34,
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["lemongrass", "lemon grass", "गवती चहा"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a lemongrass practice with organic compost, nutrient replenishment after harvest and a post-harvest growth-management treatment. Confirm the current package and product label before application.",
    sourceDetail: "The source lists 1.25 t/ha PDKV compost NPS compost and 75:25:40 kg N:P2O5:K2O/ha annually, with 25 kg N after each harvest; it also lists 100 ppm GA 30 days after each harvest.",
  },
];


/**
 * Additional farmer-relevant records from numbered PDKV Joint AGRESCO 2026
 * recommendations. Recommendations are stored with source IDs/pages; exact
 * pesticide/fertilizer quantities remain sourceDetail-only and are not sent
 * to the farmer-facing model.
 */
type PdkvAgresco2026EntryDraft = Omit<PdkvAgresco2026Entry, "sourceLabel" | "sourceUrl" | "approvalYear" | "researchSeason" | "verificationStatus"> & { verificationStatus?: string };

const ADDITIONAL_ENTRIES: PdkvAgresco2026EntryDraft[] = [
  {
    "id": "pdkv-2026-cotton-integrated-weed-management",
    "title": "Cotton integrated pre- and post-emergence weed-management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 3,
    "sourcePage": "PDF page 7",
    "applicability": "Cotton under the crop and weed conditions described in the PDKV research recommendation.",
    "matchReason": "The selected crop is cotton.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "farmerGuidance": "PDKV includes an integrated cotton weed-management programme with pre-emergence and post-emergence control followed by manual weeding. Exact products and rates must be checked against current CIBRC registration, label, weed spectrum, hybrid and local package before use.",
    "sourceDetail": "Source recommendation 3 lists alternatives involving pyrithiobac sodium + pendimethalin or diuron pre-emergence, followed by a pyrithiobac sodium + quizalofop-ethyl premix and later manual weeding. Exact rates are withheld."
  },
  {
    "id": "pdkv-2026-cotton-high-density-canopy",
    "title": "High-density compact BT cotton canopy-management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 5,
    "sourcePage": "PDF page 7",
    "applicability": "Rainfed high-density cotton using compact, short-stature BT hybrids.",
    "matchReason": "Crop details explicitly confirm compact BT cotton under high-density planting.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredIrrigation": [
      "rainfed"
    ],
    "requiredStageTerms": [
      "compact bt high-density",
      "compact bt 90x15",
      "high-density compact bt"
    ],
    "farmerGuidance": "PDKV includes a canopy-management research practice for compact, short-stature BT hybrids under high-density rainfed planting. It is not a general cotton recommendation; verify hybrid, planting geometry, crop stage and growth-regulator label with a local agronomist.",
    "sourceDetail": "The source describes 90 × 15 cm high-density planting and mepiquat chloride canopy management around square initiation, with an alternative topping practice. Exact rates and timings are withheld."
  },
  {
    "id": "pdkv-2026-cotton-defoliation",
    "title": "Cotton defoliation research at advanced boll opening",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 6,
    "sourcePage": "PDF page 7",
    "applicability": "Cotton near advanced boll opening where harvest readiness has been assessed.",
    "matchReason": "The supplied crop stage explicitly states approximately 60% boll opening.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredStageTerms": [
      "60% boll opening",
      "sixty percent boll opening"
    ],
    "farmerGuidance": "PDKV reports a defoliation research result at an advanced boll-opening stage. Do not apply a defoliant solely because this reference matches: confirm maturity, weather, harvest plan, product registration and label directions first.",
    "sourceDetail": "The source reports a thidiazuron + diuron defoliant treatment at 60% boll opening, with leaf fall observed within 5–10 days. Exact concentrations and rates are withheld."
  },
  {
    "id": "pdkv-2026-onion-weed-management",
    "title": "Onion integrated weed-management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 14,
    "sourcePage": "PDF page 8",
    "applicability": "Onion under the weed and transplanting conditions described by PDKV.",
    "matchReason": "The selected crop is onion.",
    "cropAliases": [
      "onion",
      "kanda",
      "pyaaz",
      "कांदा",
      "प्याज"
    ],
    "farmerGuidance": "PDKV includes a sequential pre-emergence and post-emergence weed-management research practice for onion. Confirm crop stage, transplanting method, weed species and current herbicide label before any chemical use.",
    "sourceDetail": "The source lists oxyfluorfen followed by alternative post-emergence premix herbicide programmes. Exact product rates are withheld."
  },
  {
    "id": "pdkv-2026-organic-cotton-manual-weeding",
    "title": "Organic cotton manual weed-management practice",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 15,
    "sourcePage": "PDF page 8",
    "applicability": "Cotton grown under a confirmed organic production system.",
    "matchReason": "The selected crop is cotton and the production system is organic.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredProductionSystems": [
      "organic"
    ],
    "farmerGuidance": "PDKV recommends two manual/intercultural weedings for organically managed cotton. Confirm field weed pressure, soil moisture and labour availability before scheduling field operations.",
    "sourceDetail": "The source recommends two weedings at 20 and 40 days after sowing."
  },
  {
    "id": "pdkv-2026-nagpur-orange-ambia-bahar-nutrition",
    "title": "Nagpur orange high-density Ambia bahar nutrient-management research",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 17,
    "sourcePage": "PDF page 8",
    "applicability": "High-density Nagpur orange orchard under Ambia bahar and drip-fertigation conditions.",
    "matchReason": "Location is Nagpur, irrigation is drip and crop details confirm high-density Ambia bahar.",
    "cropAliases": [
      "nagpur orange",
      "orange",
      "sweet orange",
      "संत्रा",
      "नागपूर संत्रा"
    ],
    "requiredLocationTerms": [
      "nagpur"
    ],
    "requiredIrrigation": [
      "drip"
    ],
    "requiredStageTerms": [
      "high-density ambia bahar",
      "high density ambia"
    ],
    "farmerGuidance": "PDKV includes a balanced fertigation research schedule for high-density Nagpur orange during Ambia bahar. Confirm orchard age, planting density, water quality, soil test and current local package before planning nutrient quantities.",
    "sourceDetail": "The source lists a balanced annual N, P, K, S, Mg, Zn, Fe and B programme divided into 18 drip applications at 15-day intervals. Exact quantities are withheld."
  },
  {
    "id": "pdkv-2026-soybean-nano-sulphur",
    "title": "Soybean nutrient-management research with nano-sulphur",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 19,
    "sourcePage": "PDF page 9",
    "applicability": "Soybean under the nutrient-management and crop-stage conditions described by PDKV.",
    "matchReason": "The selected crop is soybean.",
    "cropAliases": [
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "farmerGuidance": "PDKV includes a soybean nutrient-management practice combining a recommended basal nutrient programme with a nano-sulphur treatment at a defined crop stage. Confirm exact product identity, current label, soil test and crop stage before use.",
    "sourceDetail": "The source prints an N:P:K notation of 30:60:30 and a nano-sulphur foliar treatment at 30–45 days after sowing. Exact rates and concentration are withheld pending product and unit verification.",
    "verificationStatus": "Official PDKV PDF; nano-sulphur unit wording and product identity should be verified against the original publication and current label before application."
  },
  {
    "id": "pdkv-2026-rainfed-cotton-humic-acid",
    "title": "Rainfed BT cotton humic-acid research practice",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 22,
    "sourcePage": "PDF page 9",
    "applicability": "Rainfed BT cotton under the basal nutrient-management conditions described by PDKV.",
    "matchReason": "The selected crop is cotton and irrigation is rainfed.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredIrrigation": [
      "rainfed"
    ],
    "farmerGuidance": "PDKV includes a post-sowing humic-acid research treatment for rainfed BT cotton. The printed product name should be verified from the original university document and current label; do not substitute a similar-sounding product.",
    "sourceDetail": "The Marathi PDF text extraction prints a product name resembling 'Pidicloki-humic acid'. Product identity is uncertain; no quantity is passed to the farmer-facing model.",
    "verificationStatus": "Official PDKV PDF; extracted product identity is uncertain and requires original-page verification. Do not operationalize until verified."
  },
  {
    "id": "pdkv-2026-kagzi-lime-hasta-bahar",
    "title": "Kagzi lime Hasta bahar crop-management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 23,
    "sourcePage": "PDF page 9",
    "applicability": "Kagzi lime orchard in the Hasta bahar cycle.",
    "matchReason": "The selected crop is Kagzi lime and crop stage identifies the Hasta bahar cycle.",
    "cropAliases": [
      "kagzi lime",
      "lime",
      "lemon",
      "nimbu",
      "कागदी लिंबू"
    ],
    "requiredStageTerms": [
      "hasta bahar"
    ],
    "farmerGuidance": "PDKV includes a bahar-specific growth-regulator, nutrient and micronutrient management practice for Kagzi lime. Use only after confirming bahar, flowering stage, tree age, current product labels and local horticulture package.",
    "sourceDetail": "The source lists season-timed gibberellic acid, cycocel, potassium nitrate and micronutrient sprays around the Hasta bahar cycle. Concentrations and timings are withheld."
  },
  {
    "id": "pdkv-2026-orange-mosambi-prebearing-drip",
    "title": "Pre-fruiting orange and mosambi drip nutrient-management research",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 25,
    "sourcePage": "PDF page 9",
    "applicability": "Pre-fruiting orange and sweet-orange planting on raised beds under drip irrigation.",
    "matchReason": "The selected citrus crop is under drip and crop stage confirms a pre-fruiting orchard.",
    "cropAliases": [
      "orange",
      "sweet orange",
      "mosambi",
      "sweet lime",
      "संत्रा",
      "मोसंबी"
    ],
    "requiredIrrigation": [
      "drip"
    ],
    "requiredStageTerms": [
      "pre-fruiting",
      "pre fruiting",
      "pre-bearing",
      "pre bearing"
    ],
    "farmerGuidance": "PDKV includes a monthly split fertigation programme for pre-fruiting orange and mosambi raised-bed plantings. Confirm tree age, bed layout, plant density, soil/water tests and the current local package before calculating quantities.",
    "sourceDetail": "The source describes 6 × 3 m raised-bed plantings with monthly fertigation splits from October to June. Age-wise nutrient and fertilizer quantities are withheld."
  },
  {
    "id": "pdkv-2026-black-cumin-sowing-window",
    "title": "Black cumin sowing window and spacing research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 27,
    "sourcePage": "PDF page 10",
    "applicability": "Black cumin (kalonji) under the PDKV sowing-window recommendation.",
    "matchReason": "The selected crop is black cumin and today's date is within the source's stated sowing window.",
    "cropAliases": [
      "black cumin",
      "kalonji",
      "nigella",
      "काळे जिरे",
      "कलौंजी"
    ],
    "sowingWindow": {
      "startMonth": 10,
      "startDay": 15,
      "endMonth": 10,
      "endDay": 25
    },
    "farmerGuidance": "PDKV reports a specific October sowing window and spacing for black cumin. This is a season-specific research reference; confirm the current season's local sowing advisories and seed availability before acting.",
    "sourceDetail": "The source specifies 60 × 30 cm spacing and sowing between 15 and 25 October.",
    "verificationStatus": "Official PDKV 2025-26 research recommendation; the date window must not be treated as a universal sowing calendar."
  },
  {
    "id": "pdkv-2026-bamboo-turmeric-agroforestry",
    "title": "Bamboo–turmeric agroforestry intercropping system",
    "kind": "cropping-system",
    "sourceRecommendationNumber": 35,
    "sourcePage": "PDF page 10",
    "applicability": "Agroforestry with Bambusa balcooa or Bambusa polymorpha and turmeric as an intercrop.",
    "matchReason": "The stated crop sequence contains bamboo and turmeric.",
    "cropAliases": [
      "bamboo",
      "turmeric",
      "haldi",
      "बांबू",
      "हळद"
    ],
    "requiredSequenceTerms": [
      "bamboo",
      "turmeric"
    ],
    "farmerGuidance": "PDKV includes a bamboo–turmeric agroforestry system using specified bamboo species and turmeric as an intercrop. Confirm species identification, shade pattern, spacing and the farm's long-term land-use plan.",
    "sourceDetail": "The source specifies Bambusa balcooa or Bambusa polymorpha at 7 × 2 m spacing with turmeric as an intercrop."
  },
  {
    "id": "pdkv-2026-bamboo-residue-compost",
    "title": "Composting bamboo residues for organic manure",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 36,
    "sourcePage": "PDF page 10",
    "applicability": "Bamboo-based farming or bamboo-processing residue management.",
    "matchReason": "The selected activity explicitly identifies bamboo residue management.",
    "cropAliases": [
      "bamboo",
      "bamboo residue",
      "बांबू"
    ],
    "farmerGuidance": "PDKV describes composting bamboo residues with organic waste and a fungal decomposer. Treat this as a residue-management research reference and verify input quality and compost maturity before field application.",
    "sourceDetail": "The source gives alternative bamboo-residue, cow-dung or poultry-manure mixes with Trichoderma. Exact quantities are withheld."
  },
  {
    "id": "pdkv-2026-chickpea-potash-mobilizing-inoculant",
    "title": "Chickpea seed treatment with PDKV potash-mobilizing bacterial isolate",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 38,
    "sourcePage": "PDF page 11",
    "applicability": "Chickpea seed before sowing, using the specific PDKV isolate named in the source.",
    "matchReason": "The selected crop is chickpea/Bengal gram.",
    "cropAliases": [
      "chickpea",
      "gram",
      "bengal gram",
      "harbhara",
      "हरभरा",
      "चना"
    ],
    "farmerGuidance": "PDKV includes a pre-sowing chickpea seed treatment using a university-identified potassium-mobilizing bacterial isolate. Confirm the exact PDKV strain is available, viable and compatible with other seed treatments.",
    "sourceDetail": "The source names PDKV-CKMB-7 and specifies a seed-treatment quantity. Exact rate is withheld."
  },
  {
    "id": "pdkv-2026-citrus-nursery-root-rot",
    "title": "Integrated root-rot management in citrus primary nurseries",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 39,
    "sourcePage": "PDF page 11",
    "applicability": "Primary citrus nursery plants affected by root-rot risk.",
    "matchReason": "The crop-stage field identifies a citrus primary nursery.",
    "cropAliases": [
      "citrus",
      "orange",
      "sweet orange",
      "mosambi",
      "lemon",
      "lime",
      "संत्रा",
      "मोसंबी",
      "लिंबू"
    ],
    "requiredStageTerms": [
      "citrus nursery",
      "primary nursery",
      "nursery"
    ],
    "farmerGuidance": "PDKV includes an integrated nursery root-rot management practice involving beneficial microbes and a fungicide drench. Confirm diagnosis, exact products, registration and compatibility with a local horticulture specialist before treatment.",
    "sourceDetail": "The source lists Trichoderma harzianum, Pseudomonas fluorescens and mycorrhiza in an organic carrier followed by a carbendazim drench. Exact rates and concentrations are withheld."
  },
  {
    "id": "pdkv-2026-cotton-soybean-drone-application",
    "title": "Drone-based crop-spraying research for cotton and soybean",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 41,
    "sourcePage": "PDF page 11",
    "applicability": "Cotton or soybean pest-management operations where a legally compliant drone service is available.",
    "matchReason": "The selected crop is cotton or soybean and the source evaluates drone application as a delivery method.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास",
      "soybean",
      "soyabean",
      "सोयाबीन"
    ],
    "farmerGuidance": "PDKV reports drone spraying as a possible delivery method for cotton and soybean pest-management operations. This does not identify which pesticide to use; confirm target pest, crop-specific label, operator credentials and applicable aviation rules before any flight or spray.",
    "sourceDetail": "The source compares drone spraying with knapsack and power sprayers. Flight and spray settings are not passed to the farmer-facing model."
  },
  {
    "id": "pdkv-2026-pigeonpea-pod-fly",
    "title": "Pigeonpea pod-fly stage-based management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 42,
    "sourcePage": "PDF page 11",
    "applicability": "Pigeonpea around 50% pod formation, where field scouting confirms pod-fly risk.",
    "matchReason": "The selected crop is pigeonpea and crop stage indicates approximately 50% pod formation.",
    "cropAliases": [
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "arhar",
      "तूर",
      "तुवर"
    ],
    "requiredStageTerms": [
      "pod formation",
      "50% pods",
      "half pods"
    ],
    "farmerGuidance": "PDKV Joint AGRESCO 2026 specifically addresses pigeonpea pod-fly (shengmashi) management around 50% pod formation. Scout the crop and confirm the pest first; any chemical decision requires current registration, label, waiting period and local extension guidance. This reference does not provide a spray instruction.",
    "sourceDetail": "The source lists alternative two-spray chemical sequences around 50% pod formation. Exact ingredients, rates and timings are withheld."
  },
  {
    "id": "pdkv-2026-parthenium-biological-control",
    "title": "Biological management of Parthenium on fallow land",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 44,
    "sourcePage": "PDF page 11",
    "applicability": "Fallow or non-crop land infested with Parthenium (Congress grass), not standing food crops.",
    "matchReason": "The field activity explicitly identifies Parthenium on fallow/non-crop land.",
    "cropAliases": [
      "parthenium",
      "congress grass",
      "fallow land",
      "गाजर गवत"
    ],
    "requiredStageTerms": [
      "fallow land",
      "non-crop land",
      "parthenium infestation"
    ],
    "farmerGuidance": "PDKV reports a multi-year biological-control approach for Parthenium on fallow land. Do not release biological-control insects into crop fields or outside the target area without local agriculture-department guidance.",
    "sourceDetail": "The source recommends releasing Zygogramma beetles in the last week of July over three consecutive years."
  },
  {
    "id": "pdkv-2026-orange-fruit-fly-botanical",
    "title": "Nagpur orange fruit-fly botanical-management research",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 45,
    "sourcePage": "PDF page 11",
    "applicability": "Orange during immature fruit stage under the seasonal fruit-fly management conditions described by PDKV.",
    "matchReason": "The crop is orange and crop stage indicates immature fruit.",
    "cropAliases": [
      "orange",
      "nagpur orange",
      "sweet orange",
      "संत्रा"
    ],
    "requiredStageTerms": [
      "immature fruit",
      "fruit development"
    ],
    "sowingWindow": {
      "startMonth": 8,
      "startDay": 1,
      "endMonth": 10,
      "endDay": 31
    },
    "farmerGuidance": "PDKV includes a botanical fruit-fly management research practice for orange during immature fruit development. Confirm pest identification, local seasonal timing, crop safety and the currently approved product label before application.",
    "sourceDetail": "The source describes a karanja-oil-based botanical spray repeated during August–October at monthly intervals. Exact concentration and quantity are withheld."
  },
  {
    "id": "pdkv-2026-safflower-aphid-botanical",
    "title": "Safflower aphid management with botanical extracts",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 46,
    "sourcePage": "PDF page 11",
    "applicability": "Safflower with aphid infestation under the PDKV botanical-extract research approach.",
    "matchReason": "The selected crop is safflower and the source addresses aphid management.",
    "cropAliases": [
      "safflower",
      "karadi",
      "करडई"
    ],
    "farmerGuidance": "PDKV includes a botanical-extract research approach for safflower aphid management. Verify the pest, extract preparation, crop safety and local KVK guidance before use; do not substitute a different plant extract or concentration.",
    "sourceDetail": "The source describes fermented neem-seed-kernel or PDKV Dashparni botanical extract prepared by a specified fermentation method. Exact composition and dilution are withheld."
  },
  {
    "id": "pdkv-2026-sunflower-pollinator-attraction",
    "title": "Sunflower pollinator attraction during flowering",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 47,
    "sourcePage": "PDF page 11",
    "applicability": "Sunflower at flowering stage where pollinator activity is relevant.",
    "matchReason": "The selected crop is sunflower and crop stage indicates flowering.",
    "cropAliases": [
      "sunflower",
      "सूर्यफूल",
      "सूरजमुखी"
    ],
    "requiredStageTerms": [
      "flowering",
      "फुलोरा",
      "फूल"
    ],
    "farmerGuidance": "PDKV includes a flowering-stage practice intended to attract pollinating bees in sunflower. Protect pollinators: do not combine this with insecticide spraying, and confirm local advice before field application.",
    "sourceDetail": "The source describes a sugar-solution spray at flowering followed by a repeat after seven days. Exact concentration is withheld."
  },
  {
    "id": "pdkv-2026-nagpur-orange-sensor-irrigation",
    "title": "Sensor-based irrigation and fertigation for mature high-density Nagpur orange",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 53,
    "sourcePage": "PDF page 12",
    "applicability": "Mature Nagpur orange orchard at high density, with sensor-based irrigation and drip fertigation.",
    "matchReason": "Location is Nagpur, irrigation is drip and crop details explicitly confirm a mature high-density orchard.",
    "cropAliases": [
      "nagpur orange",
      "orange",
      "sweet orange",
      "संत्रा",
      "नागपूर संत्रा"
    ],
    "requiredLocationTerms": [
      "nagpur"
    ],
    "requiredIrrigation": [
      "drip"
    ],
    "requiredStageTerms": [
      "mature high-density orchard",
      "mature high density"
    ],
    "farmerGuidance": "PDKV includes a sensor-based irrigation and fertigation research practice for mature high-density Nagpur orange. It depends on orchard geometry and measured available-water depletion; a generic dashboard moisture percentage is not equivalent. Validate sensor placement, soil water-holding capacity, orchard age and nutrient plan before use.",
    "sourceDetail": "The source describes sensor-triggered irrigation at a stated available-water depletion and split fertigation at 15-day intervals for a 6 × 3 m orchard. Exact nutrient quantities are withheld."
  },
  {
    "id": "pdkv-2026-geospatial-resource-planning",
    "title": "Geospatial mapping for agricultural resource planning",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 54,
    "sourcePage": "PDF page 12",
    "applicability": "Large research or agricultural-resource areas requiring mapped boundaries and spatial planning.",
    "matchReason": "The request explicitly asks for geospatial resource mapping or multi-purpose farm-area maps.",
    "cropAliases": [
      "geospatial mapping",
      "resource mapping",
      "farm mapping",
      "satellite mapping",
      "GIS"
    ],
    "requiredStageTerms": [
      "geospatial mapping",
      "resource mapping",
      "GIS mapping",
      "satellite mapping"
    ],
    "farmerGuidance": "PDKV recommends geospatial technology for detailed resource mapping, boundary definition and spatial planning. A satellite layer is a planning aid; it does not by itself confirm soil fertility, crop disease or field-level irrigation need.",
    "sourceDetail": "The source describes detailed spatial information, exact boundaries and multi-purpose maps for resource management and planning."
  },
  {
    "id": "pdkv-2026-pulse-storage-iot",
    "title": "IoT monitoring for stored-pulse conditions and pests",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 59,
    "sourcePage": "PDF page 12",
    "applicability": "Stored pulses where temperature, humidity, moisture and insect activity require monitoring.",
    "matchReason": "The crop-stage field explicitly indicates post-harvest pulse storage.",
    "cropAliases": [
      "stored pulses",
      "pulse storage",
      "chickpea",
      "gram",
      "soybean",
      "तूर",
      "हरभरा"
    ],
    "requiredStageTerms": [
      "post-harvest storage",
      "stored pulses",
      "grain storage"
    ],
    "farmerGuidance": "PDKV describes an IoT-based monitoring approach for stored pulses, tracking storage conditions and insect activity. Treat it as a storage-loss monitoring aid, not a substitute for hygienic drying, safe moisture management and regular inspection.",
    "sourceDetail": "The source describes monitoring temperature, humidity, grain moisture and insect sound/vibration signatures with a university-developed IoT system."
  },
  {
    "id": "pdkv-2026-leafy-vegetable-aeroponics",
    "title": "Low-cost aeroponic structure for leafy vegetables",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 60,
    "sourcePage": "PDF page 12",
    "applicability": "Leafy-vegetable production using the low-cost aeroponic structure described by PDKV.",
    "matchReason": "The crop or production-system field explicitly identifies leafy vegetables under aeroponic cultivation.",
    "cropAliases": [
      "leafy vegetables",
      "spinach",
      "palak",
      "amaranthus",
      "मेथी",
      "पालक"
    ],
    "requiredStageTerms": [
      "aeroponics",
      "aeroponic structure",
      "soilless leafy vegetables"
    ],
    "farmerGuidance": "PDKV includes a low-cost aeroponic structure for leafy-vegetable cultivation. Before adoption, verify local power and water reliability, hygiene, nutrient-solution monitoring, crop suitability and operating costs.",
    "sourceDetail": "The source describes a low-cost structure with specified dimensions, PVC pipes and planting holes. Construction measurements are retained only as source notes."
  },
  {
    "id": "pdkv-2026-pink-bollworm-ipm",
    "title": "Pink bollworm integrated pest-management extension evidence",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 65,
    "sourcePage": "PDF page 13",
    "applicability": "Cotton with pink bollworm risk where integrated pest-management tools and extension support are required.",
    "matchReason": "The selected crop is cotton and the farmer asks about pink bollworm management.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredStageTerms": [
      "pink bollworm",
      "pink bollworm risk",
      "गुलाबी बोंडअळी"
    ],
    "farmerGuidance": "PDKV highlights integrated pink bollworm management, including biological-control tools, pheromone traps, Trichogramma cards and label-verified interventions. It also reports supply-timing problems; confirm timely local availability and follow district-level pest advisories.",
    "sourceDetail": "The source reports adoption levels for Beauveria bassiana, pheromone traps, Trichogramma cards and recommended insecticides, and notes local supply gaps. This is an extension/adoption assessment, not a new pesticide prescription."
  },
  {
    "id": "pdkv-2026-akola-climate-adaptation",
    "title": "Akola climate-resilient agriculture extension priorities",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 66,
    "sourcePage": "PDF page 13",
    "applicability": "Farmers in Akola district requiring climate-risk awareness and timely weather/agronomy advisories.",
    "matchReason": "The farm is in Akola and the request concerns climate adaptation or weather-risk planning.",
    "cropAliases": [
      "cotton",
      "soybean",
      "wheat",
      "rice",
      "maize",
      "groundnut",
      "jowar",
      "bajra",
      "bengal gram",
      "pomegranate"
    ],
    "requiredLocationTerms": [
      "akola"
    ],
    "requiredStageTerms": [
      "climate adaptation",
      "weather risk",
      "climate resilient",
      "हवामान"
    ],
    "farmerGuidance": "PDKV's extension study identifies gaps in climate-adaptation awareness and timely forecast access among surveyed Akola farmers. Use current local forecasts and crop-specific advisories; this is an extension priority, not a crop-specific input prescription.",
    "sourceDetail": "The source reports survey findings on climate-change perception, adaptation and access to forecasts among farmers in Akola district."
  },
  {
    "id": "pdkv-2026-farmer-scientist-forum",
    "title": "Farmer–scientist forum as an agricultural extension channel",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 67,
    "sourcePage": "PDF page 13",
    "applicability": "Farmers seeking crop-specific learning, demonstrations and direct access to university scientists.",
    "matchReason": "The request explicitly asks for farmer–scientist interaction, training or a university extension channel.",
    "cropAliases": [
      "soybean",
      "soyabean",
      "cotton",
      "kapas",
      "सोयाबीन",
      "कापूस"
    ],
    "requiredStageTerms": [
      "farmer scientist forum",
      "scientist interaction",
      "agricultural training",
      "शेतकरी शास्त्रज्ञ"
    ],
    "farmerGuidance": "PDKV reports improved knowledge, technology adoption and income indicators among participating soybean and cotton farmers in its scientist-forum study. Treat this as extension evidence and a reason to seek local training—not as a guaranteed individual-farm result.",
    "sourceDetail": "The source compares knowledge, adoption and income indices before/after farmer participation in the PDKV scientist forum."
  },
  {
    "id": "pdkv-2026-chia-rabi-economics",
    "title": "Chia cultivation regional economics reference for Rabi",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 70,
    "sourcePage": "PDF page 13",
    "applicability": "Rabi chia cultivation where local agronomic suitability and market access have been independently verified.",
    "matchReason": "The selected crop is chia and the season is Rabi.",
    "cropAliases": [
      "chia",
      "चिया"
    ],
    "requiredSeason": [
      "rabi"
    ],
    "farmerGuidance": "PDKV reports a favourable benefit–cost result for chia in its regional study. This is an economic reference, not proof that chia suits every soil, farm or market; confirm seed availability, local agronomy, buyer demand and price risk.",
    "sourceDetail": "The source reports a benefit–cost ratio and net-return estimate for Rabi chia. These are study outcomes, not guaranteed returns."
  },
  {
    "id": "pdkv-2026-akola-safed-onion-extension",
    "title": "Akola Safed onion seed-production and extension reference",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 71,
    "sourcePage": "PDF page 13",
    "applicability": "Onion growers and seed systems in the Akola/Vidarbha region.",
    "matchReason": "The selected crop is onion and the farm is located in Akola district.",
    "cropAliases": [
      "onion",
      "kanda",
      "pyaaz",
      "कांदा",
      "प्याज"
    ],
    "requiredLocationTerms": [
      "akola"
    ],
    "farmerGuidance": "PDKV reports a regional economic comparison favouring Akola Safed over a local onion variety and recommends stronger seed-production support. This is not a blanket variety-release or suitability claim; confirm seed identity, availability and current performance data.",
    "sourceDetail": "The source reports a historical benefit–cost comparison and cumulative economic benefit for Akola Safed onion over a stated period."
  },
  {
    "id": "pdkv-2026-rabi-maize-ipm",
    "title": "Rabi maize integrated pest-management extension recommendation",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 72,
    "sourcePage": "PDF page 13",
    "applicability": "Rabi maize where the farmer is planning integrated pest-management adoption.",
    "matchReason": "The selected crop is maize and season is Rabi.",
    "cropAliases": [
      "maize",
      "corn",
      "मका",
      "मक्का"
    ],
    "requiredSeason": [
      "rabi"
    ],
    "farmerGuidance": "PDKV recommends wider extension of an improved integrated pest-management technology for Rabi maize. The source is an extension/economic outcome, not an insecticide schedule; scout the crop and follow the current district advisory for the pest present.",
    "sourceDetail": "The source reports higher productivity and returns and reduced cultivation costs associated with adoption of an improved IPM approach in Rabi maize."
  },
  {
    "id": "pdkv-2026-sadhana-rice-extension",
    "title": "PDKV Sadhana rice regional performance and extension reference",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 74,
    "sourcePage": "PDF page 13",
    "applicability": "Rice cultivation and extension in eastern Vidarbha districts.",
    "matchReason": "The selected crop is rice and the farm is in eastern Vidarbha.",
    "cropAliases": [
      "rice",
      "paddy",
      "dhan",
      "भात",
      "धान"
    ],
    "requiredDistricts": [
      "nagpur",
      "bhandara",
      "gondia",
      "gondiya",
      "gadchiroli",
      "chandrapur"
    ],
    "farmerGuidance": "PDKV reports a regional benefit–cost and productivity result for PDKV Sadhana rice in eastern Vidarbha and recommends extension promotion. This is not a new variety-release statement or guaranteed yield claim; confirm seed authenticity, local water regime and current rice package.",
    "sourceDetail": "The source reports a comparison of benefit–cost ratio, per-hectare yield gain and gross returns for PDKV Sadhana rice versus a prevailing variety."
  },
  {
    "id": "pdkv-2026-summer-leafy-vegetable-extension",
    "title": "Summer leafy-vegetable production extension for irrigated Nagpur farms",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 75,
    "sourcePage": "PDF page 13",
    "applicability": "Summer leafy-vegetable cultivation by farmers with irrigation in Nagpur district.",
    "matchReason": "The farm is in Nagpur, season is Summer and crop is a leafy vegetable.",
    "cropAliases": [
      "leafy vegetables",
      "amaranthus",
      "spinach",
      "palak",
      "fenugreek",
      "methi",
      "चवळी",
      "पालक",
      "मेथी"
    ],
    "requiredLocationTerms": [
      "nagpur"
    ],
    "requiredSeason": [
      "summer"
    ],
    "requiredIrrigation": [
      "irrigated",
      "drip",
      "well"
    ],
    "farmerGuidance": "PDKV identifies selected leafy vegetables as promising options for irrigated summer cultivation in Nagpur district. Confirm local water availability, heat tolerance, labour, market demand and current prices before choosing a crop.",
    "sourceDetail": "The source reports benefit–cost ratios for amaranthus, spinach and fenugreek in summer and recommends extension outreach to irrigated Nagpur farmers."
  },
  {
    "id": "pdkv-2026-gadchiroli-wild-vegetable-market",
    "title": "Wild-vegetable livelihood and local-market development in Gadchiroli",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 76,
    "sourcePage": "PDF page 13",
    "applicability": "Wild-vegetable collection and local-market support in tribal areas of Gadchiroli district.",
    "matchReason": "The farm activity explicitly identifies Gadchiroli wild-vegetable marketing.",
    "cropAliases": [
      "wild vegetables",
      "forest vegetables",
      "रानभाज्या"
    ],
    "requiredLocationTerms": [
      "gadchiroli"
    ],
    "requiredStageTerms": [
      "wild vegetable marketing",
      "forest vegetable market",
      "रानभाज्या"
    ],
    "farmerGuidance": "PDKV describes a livelihood and market-access opportunity involving wild vegetables in Gadchiroli. This is a local-market reference, not a recommendation to cultivate or harvest protected wild species.",
    "sourceDetail": "The source reports annual income and employment days associated with wild-vegetable sales in tribal areas and recommends developing local markets."
  }
];

ENTRIES.push(...ADDITIONAL_ENTRIES.map((entry) => ({
  ...entry,
  sourceLabel: SOURCE_LABEL,
  sourceUrl: SOURCE_URL,
  approvalYear: 2026 as const,
  researchSeason: "2025-26" as const,
  verificationStatus: entry.verificationStatus || "Official PDKV PDF; verify exact crop, field conditions and current label/package before operational use.",
})));


/**
 * Further numbered crop, post-harvest and extension references.
 * Extension outcomes are evidence for outreach/programme design, not
 * deterministic field prescriptions or guaranteed farm returns.
 */
type PdkvAgresco2026MoreEntry = Omit<PdkvAgresco2026Entry, "sourceLabel" | "sourceUrl" | "approvalYear" | "researchSeason" | "verificationStatus"> & { verificationStatus?: string };

const MORE_ENTRIES: PdkvAgresco2026MoreEntry[] = [
  {
    "id": "pdkv-2026-green-gram-rhizobium-seed-treatment",
    "title": "Green gram seed treatment with PDKV-AMR-18-29 Rhizobium isolate",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 37,
    "sourcePage": "PDF page 11",
    "applicability": "Green gram (mung bean) before sowing, using the specific PDKV Rhizobium isolate named in the source.",
    "matchReason": "The selected crop is green gram/mung bean.",
    "cropAliases": [
      "green gram",
      "mung bean",
      "moong",
      "मूग",
      "मुग"
    ],
    "farmerGuidance": "PDKV Joint AGRESCO 2026 includes a pre-sowing seed-treatment recommendation for green gram using the university's PDKV-AMR-18-29 Rhizobium isolate. Confirm the exact strain, viability, seed-treatment compatibility and local availability before use.",
    "sourceDetail": "The source specifies Rhizobium isolate PDKV-AMR-18-29 at 25 g/kg seed. Exact treatment quantity is retained only as a source note, not sent to the farmer-facing model."
  },
  {
    "id": "pdkv-2026-stored-pulse-uv-beetle-control",
    "title": "UV-based equipment research for beetle management in stored pulses",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 43,
    "sourcePage": "PDF page 11",
    "applicability": "Stored pulse grains where pulse-beetle management is required after harvest.",
    "matchReason": "The crop-stage field explicitly identifies post-harvest pulse storage and beetle risk.",
    "cropAliases": [
      "stored pulses",
      "pulse storage",
      "chickpea",
      "gram",
      "soybean",
      "green gram",
      "mung bean",
      "pigeonpea",
      "tur",
      "toor",
      "हरभरा",
      "मूग"
    ],
    "requiredStageTerms": [
      "post-harvest storage",
      "stored pulses",
      "grain storage"
    ],
    "farmerGuidance": "PDKV Joint AGRESCO 2026 describes a university-developed UV-based equipment approach for pulse-beetle management in stored pulses. This is a post-harvest equipment reference, not a field-spray recommendation. Confirm equipment availability, safe operating instructions and grain-quality requirements before use.",
    "sourceDetail": "The source recommends placing stored pulses in a PDKV-developed UV irradiation device for a specified exposure period and distance. Operating parameters are not sent to the farmer-facing model."
  },
  {
    "id": "pdkv-2026-nutrition-garden-extension",
    "title": "Nutrition-garden extension programme",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 62,
    "sourcePage": "PDF page 13",
    "applicability": "Households or farmers planning a nutrition garden for improved household vegetable diversity and dietary access.",
    "matchReason": "The farm activity or crop-purpose field explicitly identifies a nutrition/kitchen garden.",
    "cropAliases": [
      "nutrition garden",
      "kitchen garden",
      "home garden",
      "poshan vatika",
      "पोषण बाग",
      "परसबाग"
    ],
    "requiredStageTerms": [
      "nutrition garden",
      "kitchen garden",
      "home garden",
      "poshan vatika",
      "पोषण बाग"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 extension assessment recommends wider promotion of nutrition gardens through agricultural extension services. Treat this as a household food-diversity initiative; choose vegetables according to household needs, season, water availability and local guidance rather than applying a fixed crop mix.",
    "sourceDetail": "The source reports changes in food intake, crop diversity and household vegetable-purchase costs among nutrition-garden beneficiaries. These are programme outcomes, not guaranteed results for an individual household."
  },
  {
    "id": "pdkv-2026-west-vidarbha-mustard-demonstration",
    "title": "West Vidarbha mustard demonstration and farmer-training evidence",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 63,
    "sourcePage": "PDF page 13",
    "applicability": "Mustard farmers in West Vidarbha where university-led demonstrations and seed-system coordination can be arranged.",
    "matchReason": "The selected crop is mustard and the farm is in West Vidarbha.",
    "cropAliases": [
      "mustard",
      "rai",
      "sarson",
      "मोहरी",
      "सरसों"
    ],
    "requiredLocationTerms": [
      "west vidarbha",
      "akola",
      "amravati",
      "buldana",
      "buldhana",
      "washim",
      "yavatmal"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 extension study supports more mustard demonstrations, training and coordination between university scientists and the state seed corporation in West Vidarbha. This is extension evidence, not a new seed variety or a field-level fertilizer prescription.",
    "sourceDetail": "The source reports programme-level changes in farmer knowledge, technology adoption, productivity and per-hectare income after mustard demonstrations. Do not present these study effects as guaranteed outcomes for an individual farm."
  },
  {
    "id": "pdkv-2026-cotton-micrograde-xi-extension",
    "title": "PDKV Liquid Micro Grade XI cotton extension evidence",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 64,
    "sourcePage": "PDF page 13",
    "applicability": "Cotton demonstrations and extension programmes where the exact PDKV Liquid Micro Grade XI product is being evaluated.",
    "matchReason": "The selected crop is cotton and the farmer specifically asks about PDKV Liquid Micro Grade XI or its demonstration programme.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredStageTerms": [
      "micro grade xi",
      "micrograde xi",
      "pdkv liquid micro"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 extension assessment reports farmer adoption and production observations associated with PDKV Liquid Micro Grade XI demonstrations. This is not a fertilizer-dose recommendation or a substitute for a soil test. Verify the exact product identity, composition, registration and label before considering use.",
    "sourceDetail": "The source reports awareness, attitude and adoption levels and a cotton-yield observation associated with Liquid Micro Grade XI extension demonstrations. It does not provide a farm-specific product dose."
  },
  {
    "id": "pdkv-2026-pdkv-adarsh-village-model",
    "title": "PDKV Adarsh Village integrated rural and farm-development model",
    "kind": "crop-practice",
    "sourceRecommendationNumber": 69,
    "sourcePage": "PDF page 13",
    "applicability": "Integrated farming and rural-livelihood planning in Vidarbha where coordinated university and development-agency support is available.",
    "matchReason": "The farm request explicitly asks about integrated farming, village-level agriculture development or the PDKV Adarsh Village model.",
    "cropAliases": [
      "integrated farming",
      "integrated agriculture",
      "adarsh village",
      "model village",
      "farm livelihood",
      "एकात्मिक शेती",
      "आदर्श गाव"
    ],
    "requiredStageTerms": [
      "integrated farming",
      "integrated agriculture",
      "adarsh village",
      "model village",
      "village development",
      "एकात्मिक शेती"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 evaluation reports outcomes from its Adarsh Village programme across Vidarbha. Treat it as an integrated rural-development and extension model requiring local coordination, not as a yield or income guarantee for an individual farm.",
    "sourceDetail": "The source describes a three-year evaluation of the PDKV Adarsh Village programme covering village and household income, crop productivity, cultivation costs, value-chain and integrated-farming outcomes."
  }
];


/**
 * The remaining 18 numbered recommendations complete the numbered PDKV
 * 2025-26 crop-production technology list. These include value-addition,
 * livestock, post-harvest, machinery and enterprise records; the type and
 * purpose gates prevent them from leaking into ordinary crop prescriptions.
 */
type PdkvAgresco2026FinalEntry = Omit<PdkvAgresco2026Entry, "sourceLabel" | "sourceUrl" | "approvalYear" | "researchSeason" | "verificationStatus"> & { verificationStatus?: string };

const FINAL_NUMBERED_ENTRIES: PdkvAgresco2026FinalEntry[] = [
  {
    "id": "pdkv-2026-deep-black-soil-urdbean-wheat-organic-n",
    "title": "Integrated organic nitrogen management for Urdbean and wheat on deep black soils",
    "kind": "nutrient-management",
    "sourceRecommendationNumber": 20,
    "sourcePage": "PDF page 9",
    "applicability": "Urdbean and wheat on deep black soils in Vidarbha, with FYM incorporated into the recommended nutrient programme.",
    "matchReason": "The selected crop is wheat or Urdbean, the soil is explicitly identified as deep black, and the farm lies in PDKV's Vidarbha jurisdiction.",
    "cropAliases": [
      "wheat",
      "gehun",
      "गहू",
      "urdbean",
      "black gram",
      "urad",
      "उडीद"
    ],
    "requiredSoilTerms": [
      "deep black",
      "deep vertisol",
      "deep black cotton soil"
    ],
    "farmerGuidance": "PDKV Joint AGRESCO 2026 includes a soil-organic-matter practice for Urdbean and wheat on deep black soils in Vidarbha. The Marathi PDF text extraction has an uncertain crop word; verify the original wording with PDKV/KVK before operational use. Do not treat this as a substitute for a soil-test-based nutrient plan.",
    "sourceDetail": "The source states 75% of the recommended fertilizer dose plus 25% of nitrogen through 5 tonnes FYM. The crop word in the extracted Marathi text appears OCR-ambiguous between Urdbean and another term; keep the record withheld unless the crop is confirmed.",
    "verificationStatus": "Official PDKV PDF; OCR/extracted crop wording is ambiguous. Do not operationalize until the exact crop and original line are verified."
  },
  {
    "id": "pdkv-2026-dragonfruit-hardfruit-jam",
    "title": "Dragon-fruit and hard-fruit pulp blended jam value-addition reference",
    "kind": "value-addition",
    "sourceRecommendationNumber": 24,
    "sourcePage": "PDF page 9",
    "applicability": "Small-scale fruit processors working with pink-fleshed dragon fruit and the hard-fruit pulp identified in the PDKV formulation.",
    "matchReason": "The farmer's crop-purpose explicitly asks for jam or fruit-pulp processing using dragon fruit.",
    "cropAliases": [
      "dragon fruit",
      "dragonfruit",
      "pitaya",
      "ड्रॅगन फ्रूट"
    ],
    "requiredPurposeTerms": [
      "jam",
      "fruit processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes a blended jam formulation using pink-fleshed dragon-fruit pulp and a second hard-fruit pulp. Confirm the identity and food-safety suitability of the second fruit, processing hygiene, permitted additives, shelf-life testing and applicable FSSAI requirements before commercial sale.",
    "sourceDetail": "The Marathi source lists a blend of 70% pink-fleshed dragon-fruit pulp and 30% 'hard fruit' pulp. The source extraction does not identify the second fruit more precisely."
  },
  {
    "id": "pdkv-2026-orange-burfi-value-addition",
    "title": "Orange and ash-gourd burfi value-addition formulation",
    "kind": "value-addition",
    "sourceRecommendationNumber": 26,
    "sourcePage": "PDF page 10",
    "applicability": "Orange growers or processors considering a local fruit-based sweet product.",
    "matchReason": "The farm's crop-purpose explicitly asks about orange burfi or fruit-based sweet processing.",
    "cropAliases": [
      "orange",
      "nagpur orange",
      "sweet orange",
      "संत्रा"
    ],
    "requiredPurposeTerms": [
      "burfi",
      "sweet processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes an orange-pulp and ash-gourd-based burfi formulation. Treat it as a product-development reference, not a validated commercial shelf-life specification; verify food-safety, moisture control, recipe repeatability, packaging and FSSAI requirements before sale.",
    "sourceDetail": "The source lists orange pulp and ash-gourd gratings at 39.25% each, with sugar and khoya at 18.75% each."
  },
  {
    "id": "pdkv-2026-watermelon-beetroot-beverage",
    "title": "Watermelon and beetroot blended beverage/wine processing research",
    "kind": "value-addition",
    "sourceRecommendationNumber": 29,
    "sourcePage": "PDF page 10",
    "applicability": "Watermelon and beetroot growers exploring fruit/vegetable processing and value addition.",
    "matchReason": "The farm-purpose explicitly requests watermelon-beetroot beverage processing.",
    "cropAliases": [
      "watermelon",
      "tarbuj",
      "beetroot",
      "beet",
      "कलिंगड",
      "बीट"
    ],
    "requiredPurposeTerms": [
      "beverage processing",
      "wine",
      "juice blend",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes a watermelon-beetroot blended 'wine' formulation in its processing recommendations. The PDF does not make the alcoholic/non-alcoholic classification clear in the extracted text; confirm the exact product category, licensing, food-safety and FSSAI requirements before any commercial activity.",
    "sourceDetail": "The source describes an 80:20 watermelon-to-beetroot juice blend and honey to reach 24° Brix. It refers to the product as wine; do not assume it is non-alcoholic."
  },
  {
    "id": "pdkv-2026-ambadi-syrup",
    "title": "Ambadi/roselle flower-petal syrup preservation reference",
    "kind": "value-addition",
    "sourceRecommendationNumber": 32,
    "sourcePage": "PDF page 10",
    "applicability": "Ambadi (roselle) growers and processors seeking syrup or flower-based product value addition.",
    "matchReason": "The selected crop or processing purpose explicitly identifies Ambadi/roselle syrup.",
    "cropAliases": [
      "ambadi",
      "roselle",
      "hibiscus",
      "अंबाडी",
      "अंबाडी फुल"
    ],
    "requiredPurposeTerms": [
      "syrup",
      "flower syrup",
      "value addition",
      "processing"
    ],
    "farmerGuidance": "PDKV includes an Ambadi flower-petal syrup formulation with a target soluble-solids level and ambient-storage study. Confirm microbiological safety, validated thermal processing, container hygiene, storage stability and FSSAI requirements before selling or claiming a shelf life.",
    "sourceDetail": "The source specifies 25% flower-petal pulp, 70° Brix total soluble solids and up to 180 days of storage at ambient temperature. Treat the study outcome as source evidence, not a guaranteed shelf life for an unvalidated recipe."
  },
  {
    "id": "pdkv-2026-metarhizium-mm2-isolate",
    "title": "PDKV-MM-2 Metarhizium anisopliae isolate research-evidence record",
    "kind": "research-evidence",
    "sourceRecommendationNumber": 40,
    "sourcePage": "PDF page 11",
    "applicability": "Researchers, extension staff or farmers specifically asking about the PDKV-MM-2 microbial isolate.",
    "matchReason": "The request explicitly identifies PDKV-MM-2 or the named Metarhizium isolate.",
    "cropAliases": [
      "pdkv-mm-2",
      "metarhizium anisopliae",
      "metarhizium mm-2"
    ],
    "requiredPurposeTerms": [
      "pdkv-mm-2",
      "metarhizium research",
      "microbial isolate"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 document records PDKV-MM-2 as a Metarhizium anisopliae isolate showing plant-growth-promoting potential and recommends it for registration in a useful-microorganism group. This is a research/registration record, not confirmation of a registered commercial bio-input or permission to apply it to crops.",
    "sourceDetail": "Source recommendation 40 describes the isolate's plant growth promotion potential and recommends registration in a beneficial microorganism group.",
    "verificationStatus": "Research isolate only. Do not recommend field application or imply commercial registration until PDKV and the relevant registration authority confirm its status."
  },
  {
    "id": "pdkv-2026-kaveri-poultry-azolla-feed",
    "title": "Fresh Azolla inclusion in Kaveri poultry feed",
    "kind": "livestock",
    "sourceRecommendationNumber": 48,
    "sourcePage": "PDF page 11",
    "applicability": "Kaveri poultry under the enclosed-poultry rearing conditions described by PDKV.",
    "matchReason": "The farm purpose explicitly asks about Kaveri poultry nutrition or Azolla feed inclusion.",
    "cropAliases": [
      "kaveri poultry",
      "kaveri chicken",
      "poultry",
      "azolla poultry feed",
      "कावेरी कोंबडी"
    ],
    "requiredPurposeTerms": [
      "poultry feed",
      "kaveri poultry",
      "poultry nutrition",
      "azolla feed"
    ],
    "farmerGuidance": "PDKV includes fresh Azolla as a partial feed ingredient in its Kaveri poultry research recommendation. Confirm feed formulation balance, hygienic Azolla production, moisture and contamination control, bird age and veterinary nutrition guidance before changing a commercial ration.",
    "sourceDetail": "The source recommends 15% fresh/wet Azolla inclusion in the feed of Kaveri birds under enclosed poultry rearing."
  },
  {
    "id": "pdkv-2026-orange-kalakand",
    "title": "Orange kalakand dairy value-addition formulation",
    "kind": "value-addition",
    "sourceRecommendationNumber": 49,
    "sourcePage": "PDF page 11",
    "applicability": "Orange growers and dairy processors developing an orange-based value-added sweet.",
    "matchReason": "The purpose explicitly identifies orange kalakand or dairy-fruit processing.",
    "cropAliases": [
      "orange",
      "nagpur orange",
      "sweet orange",
      "संत्रा"
    ],
    "requiredPurposeTerms": [
      "kalakand",
      "dairy processing",
      "sweet processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes an orange-juice and buffalo-milk-based kalakand formulation. Treat it as a product-development reference and verify dairy hygiene, cold chain, microbial safety, shelf life, packaging and FSSAI requirements before sale.",
    "sourceDetail": "The source lists buffalo milk with 7.5% sugar and 20% orange juice."
  },
  {
    "id": "pdkv-2026-mint-kulfi",
    "title": "Mint-leaf-juice kulfi value-addition formulation",
    "kind": "value-addition",
    "sourceRecommendationNumber": 50,
    "sourcePage": "PDF page 11",
    "applicability": "Dairy processors and mint growers considering a mint-based frozen dairy product.",
    "matchReason": "The processing purpose explicitly identifies mint kulfi or mint dairy value addition.",
    "cropAliases": [
      "mint",
      "pudina",
      "पुदिना"
    ],
    "requiredPurposeTerms": [
      "kulfi",
      "frozen dairy",
      "mint processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes a mint-leaf-juice kulfi formulation. Verify hygienic milk handling, heat treatment, freezing conditions, cold-chain continuity, shelf life and FSSAI requirements before commercial production.",
    "sourceDetail": "The source lists 15% mint-leaf juice and 15% sugar in concentrated cow milk."
  },
  {
    "id": "pdkv-2026-custard-apple-shrikhand",
    "title": "Custard-apple shrikhand value-addition formulation",
    "kind": "value-addition",
    "sourceRecommendationNumber": 51,
    "sourcePage": "PDF page 11",
    "applicability": "Custard-apple growers and dairy processors considering a fruit-based shrikhand product.",
    "matchReason": "The processing purpose explicitly identifies custard-apple shrikhand.",
    "cropAliases": [
      "custard apple",
      "sitaphal",
      "sugar apple",
      "सीताफळ"
    ],
    "requiredPurposeTerms": [
      "shrikhand",
      "dairy processing",
      "sweet processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes a custard-apple-pulp shrikhand formulation. Verify pulp preparation, dairy hygiene, cold-chain control, microbial safety and FSSAI requirements; the research formulation is not a commercial shelf-life guarantee.",
    "sourceDetail": "The source lists 45% sugar and 15% custard-apple pulp in chakka prepared from cow milk."
  },
  {
    "id": "pdkv-2026-mahua-shrikhand",
    "title": "Mahua-flower shrikhand value-addition formulation",
    "kind": "value-addition",
    "sourceRecommendationNumber": 52,
    "sourcePage": "PDF page 11",
    "applicability": "Mahua-growing communities and dairy processors exploring mahua-flower food products.",
    "matchReason": "The processing purpose explicitly identifies Mahua shrikhand or Mahua-flower dairy value addition.",
    "cropAliases": [
      "mahua",
      "madhuca",
      "महुआ"
    ],
    "requiredPurposeTerms": [
      "shrikhand",
      "mahua processing",
      "dairy processing",
      "value addition"
    ],
    "farmerGuidance": "PDKV includes a Mahua-flower shrikhand formulation. Confirm the exact edible-flower processing method, source quality, dairy hygiene, cold-chain safety, consumer acceptability and FSSAI requirements before commercial production.",
    "sourceDetail": "The source lists 45% sugar and 20% finely ground boiled Mahua flowers in chakka prepared from buffalo milk."
  },
  {
    "id": "pdkv-2026-animal-feed-pelletizing",
    "title": "Soybean-straw and pigeonpea-residue pelletized livestock-feed reference",
    "kind": "livestock",
    "sourceRecommendationNumber": 55,
    "sourcePage": "PDF page 12",
    "applicability": "Livestock farms and feed processors using crop residues for feed-pellet production.",
    "matchReason": "The farm purpose explicitly identifies animal-feed pellet production or crop-residue feed use.",
    "cropAliases": [
      "soybean",
      "soyabean",
      "pigeonpea",
      "pigeon pea",
      "tur",
      "toor",
      "सोयाबीन",
      "तूर"
    ],
    "requiredPurposeTerms": [
      "animal feed",
      "feed pellet",
      "pelletized feed",
      "livestock feed"
    ],
    "farmerGuidance": "PDKV includes an electrically driven flat-die pelletizer and a crop-residue feed-pellet formulation as an animal-nutrition value chain reference. Verify feed composition, moisture, mould/mycotoxin risk, animal species, nutrient adequacy and machine safety with a qualified livestock nutritionist before use.",
    "sourceDetail": "The source describes soybean straw at 30% moisture and 1 mm particle size for pelletizing, and a protein-rich supplement based on pigeonpea chaff with mineral mixture, salt and jaggery. The exact source formulation is retained only for traceability."
  },
  {
    "id": "pdkv-2026-safflower-cake-fuel-pellets",
    "title": "Safflower deoiled-cake fuel-pellet processing",
    "kind": "value-addition",
    "sourceRecommendationNumber": 56,
    "sourcePage": "PDF page 12",
    "applicability": "Safflower processors and rural enterprises with access to deoiled safflower cake and a suitable pelletizing unit.",
    "matchReason": "The farm purpose explicitly asks about safflower-cake fuel pellets or biomass energy.",
    "cropAliases": [
      "safflower",
      "karadi",
      "safflower cake",
      "करडई"
    ],
    "requiredPurposeTerms": [
      "fuel pellet",
      "biomass energy",
      "pellet production",
      "safflower cake"
    ],
    "farmerGuidance": "PDKV includes a tractor-PTO pelletizer and a safflower deoiled-cake biomass-fuel formulation. Evaluate feedstock supply, combustion emissions, occupational safety, equipment guarding, fire risk and local environmental requirements before investing.",
    "sourceDetail": "The source recommends a 70:30 mixing ratio involving the named biomass feedstock and deoiled safflower cake. The first ingredient's Marathi term should be verified before commercial process design."
  },
  {
    "id": "pdkv-2026-citrus-sensor-sorting-machine",
    "title": "Sensor-based orange and mosambi fruit sorting equipment",
    "kind": "farm-machinery",
    "sourceRecommendationNumber": 57,
    "sourcePage": "PDF page 12",
    "applicability": "Orange and sweet-lime packhouses or grower groups sorting fruit by spectral wavelength and colour variation.",
    "matchReason": "The crop or enterprise purpose explicitly identifies citrus fruit grading or sorting equipment.",
    "cropAliases": [
      "orange",
      "nagpur orange",
      "mosambi",
      "sweet lime",
      "संत्रा",
      "मोसंबी"
    ],
    "requiredPurposeTerms": [
      "fruit sorting",
      "citrus grading",
      "packhouse",
      "sorting equipment"
    ],
    "farmerGuidance": "PDKV describes a university-developed sensor-based unit that classifies oranges and mosambi by spectral wavelength and colour variation to separate defective fruit. Treat it as a post-harvest equipment reference; verify capacity, throughput, accuracy, service support and total cost before purchase.",
    "sourceDetail": "Source recommendation 57 describes sensor-based measurement of spectral wavelength and colour difference to sort citrus and separate defective fruit."
  },
  {
    "id": "pdkv-2026-custard-apple-uv-preservation",
    "title": "UV treatment and edible-wax coating for custard-apple shelf-life extension",
    "kind": "post-harvest",
    "sourceRecommendationNumber": 58,
    "sourcePage": "PDF page 12",
    "applicability": "Custard-apple post-harvest handling and storage.",
    "matchReason": "The selected crop or enterprise purpose explicitly asks about custard-apple preservation, shelf life or post-harvest handling.",
    "cropAliases": [
      "custard apple",
      "sitaphal",
      "sugar apple",
      "सीताफळ"
    ],
    "requiredPurposeTerms": [
      "post-harvest",
      "shelf life",
      "fruit preservation",
      "storage"
    ],
    "farmerGuidance": "PDKV describes a UV-based post-harvest treatment followed by edible-wax coating as a shelf-life improvement research approach for custard apple. Validate the exact treatment, food-contact equipment, operator safety, edible-coating specification and local storage conditions before adopting it.",
    "sourceDetail": "The source reports up to four additional days of shelf life compared with untreated fruit, with UV exposure from both sides followed by a 70% edible-wax coating and no fungicide. Detailed UV operating instructions are not passed to the farmer-facing model."
  },
  {
    "id": "pdkv-2026-cotton-drone-sprayer-equipment",
    "title": "PDKV battery-operated drone-sprayer equipment for cotton",
    "kind": "farm-machinery",
    "sourceRecommendationNumber": 61,
    "sourcePage": "PDF page 13",
    "applicability": "Cotton growers or custom-hiring enterprises evaluating a university-developed drone-sprayer platform.",
    "matchReason": "The crop or farm-purpose explicitly identifies cotton drone-sprayer equipment or custom-hiring service.",
    "cropAliases": [
      "cotton",
      "kapas",
      "कापूस",
      "कपास"
    ],
    "requiredPurposeTerms": [
      "drone sprayer",
      "drone spraying equipment",
      "custom hiring",
      "spray drone"
    ],
    "farmerGuidance": "PDKV lists a battery-operated hexacopter sprayer configuration for cotton. This is an equipment reference, not a pesticide recommendation or authorization to fly. Check current DGCA rules, approved type certification, remote-pilot eligibility, local permissions, product labels, drift risk and service support before use.",
    "sourceDetail": "The source gives a four-flat-fan-nozzle sprayer configuration and flight/application settings. Those operational parameters are not sent to the farmer-facing model."
  },
  {
    "id": "pdkv-2026-bamboo-artisan-enterprise",
    "title": "Bamboo handicraft training and rural-enterprise development",
    "kind": "agri-enterprise",
    "sourceRecommendationNumber": 68,
    "sourcePage": "PDF page 13",
    "applicability": "Bamboo-growing communities and traditional bamboo artisans in Vidarbha seeking skill development and market-linked livelihood support.",
    "matchReason": "The request explicitly identifies bamboo handicrafts, bamboo enterprise or artisan training.",
    "cropAliases": [
      "bamboo",
      "bambusa",
      "बांबू"
    ],
    "requiredPurposeTerms": [
      "bamboo handicraft",
      "bamboo craft",
      "artisan training",
      "bamboo enterprise"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 study recommends training traditional artisans in bamboo handicrafts and promoting bamboo enterprises through relevant government agencies. Treat its income figures as study observations, not a guaranteed business outcome; verify training availability, buyer demand, design support and market access.",
    "sourceDetail": "The source reports higher annual income among trained bamboo artisans than among untrained traditional artisans and recommends handicraft training and enterprise promotion."
  },
  {
    "id": "pdkv-2026-vidarbha-sericulture-market",
    "title": "Vidarbha sericulture livelihood and Nagpur cocoon-market access",
    "kind": "agri-enterprise",
    "sourceRecommendationNumber": 73,
    "sourcePage": "PDF page 13",
    "applicability": "Sericulture farmers and prospective silk producers in Vidarbha facing distant cocoon-market access.",
    "matchReason": "The request explicitly identifies sericulture, silk production or cocoon-market access in Vidarbha.",
    "cropAliases": [
      "sericulture",
      "silkworm",
      "silk",
      "cocoon",
      "रेशीम शेती",
      "रेशीम"
    ],
    "requiredPurposeTerms": [
      "sericulture",
      "silk production",
      "cocoon marketing",
      "silk market"
    ],
    "farmerGuidance": "PDKV's Joint AGRESCO 2026 study identifies sericulture as a potentially profitable Vidarbha livelihood and highlights transport cost caused by the distance to the Ramnagar cocoon market. It recommends a well-equipped market in Nagpur. Confirm current market access, cocoon procurement, rearing support and demand before investing.",
    "sourceDetail": "The source reports a benefit-cost ratio of 2.08 and identifies distance to the Ramnagar market in Karnataka as a major transport-cost constraint for Vidarbha farmers."
  }
];

MORE_ENTRIES.push(...FINAL_NUMBERED_ENTRIES);


ENTRIES.push(...MORE_ENTRIES.map((entry) => ({
  ...entry,
  sourceLabel: SOURCE_LABEL,
  sourceUrl: SOURCE_URL,
  approvalYear: 2026 as const,
  researchSeason: "2025-26" as const,
  verificationStatus: entry.verificationStatus || "Official PDKV PDF; verify product identity, field applicability and local extension guidance before operational use.",
})));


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

function isMaharashtraLocation(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("maharashtra") ||
    normalized.includes("vidarbha") ||
    includesAny(normalized, VIDARBHA_DISTRICTS);
}

function isPdkvJurisdiction(location: string): boolean {
  const normalized = normalize(location);
  return normalized.includes("vidarbha") || includesAny(normalized, VIDARBHA_DISTRICTS);
}

function isWithinSowingWindow(window: PdkvAgresco2026Entry["sowingWindow"]): boolean {
  if (!window) return true;
  const now = new Date();
  const month = now.getMonth() + 1;
  const day = now.getDate();
  const current = month * 100 + day;
  const start = window.startMonth * 100 + window.startDay;
  const end = window.endMonth * 100 + window.endDay;
  return current >= start && current <= end;
}

function matchesEntry(entry: PdkvAgresco2026Entry, input: PdkvAgresco2026FarmInput): boolean {
  const crop = normalize(input.crop);
  const soil = normalize(input.soilType);
  const irrigation = normalize(input.irrigationMethod);
  const location = normalize(input.location);
  const season = normalize(input.season ?? "");
  const sequence = normalize(input.cropSequence ?? "");
  const stage = normalize(input.cropStage ?? "");
  const productionSystem = normalize(input.productionSystem ?? "");
  const cropPurpose = normalize(input.cropPurpose ?? "");

  if (!includesAny(crop, entry.cropAliases)) return false;
  if (!isMaharashtraLocation(input.location)) return false;
  // PDKV agronomy/production practices are held to its Vidarbha jurisdiction.
  // Only individually released varieties with explicit Maharashtra-wide or
  // named-zone wording may be matched outside this local practice boundary.
  if (entry.kind !== "variety" && !isPdkvJurisdiction(input.location)) return false;
  if (entry.requiredDistricts?.length && !includesAny(location, entry.requiredDistricts)) return false;
  if (entry.requiredIrrigation?.length && !includesAny(irrigation, entry.requiredIrrigation)) return false;
  if (entry.requiredSoilTerms?.length && !includesAny(soil, entry.requiredSoilTerms)) return false;
  if (entry.requiredSeason?.length && !includesAny(season, entry.requiredSeason)) return false;
  if (entry.requiredSequenceTerms?.length && !includesAll(sequence, entry.requiredSequenceTerms)) return false;
  if (entry.requiredStageTerms?.length && !includesAny(stage, entry.requiredStageTerms)) return false;
  if (entry.requiredLocationTerms?.length && !includesAny(location, entry.requiredLocationTerms)) return false;
  if (entry.requiredProductionSystems?.length && !includesAny(productionSystem, entry.requiredProductionSystems)) return false;
  if (entry.requiredPurposeTerms?.length && !includesAny(cropPurpose, entry.requiredPurposeTerms)) return false;
  if (entry.sowingWindow && !isWithinSowingWindow(entry.sowingWindow)) return false;

  // Some entries are Vidarbha-only and must not be generalized statewide.
  if (
    entry.requiredDistricts?.some((district) => VIDARBHA_DISTRICTS.includes(district)) &&
    !isPdkvJurisdiction(input.location)
  ) return false;

  return true;
}

export function buildPdkvAgresco2026Context(input: PdkvAgresco2026FarmInput): {
  promptContext: string;
  matchedRecommendations: PdkvAgresco2026Reference[];
} {
  const matched = ENTRIES.filter((entry) => matchesEntry(entry, input));
  const matchedRecommendations: PdkvAgresco2026Reference[] = matched.map((entry) => ({
    id: entry.id,
    title: entry.title,
    kind: entry.kind,
    applicability: entry.applicability,
    matchReason: entry.matchReason,
    sourceLabel: entry.sourceLabel,
    sourceUrl: entry.sourceUrl,
    approvalYear: entry.approvalYear,
    researchSeason: entry.researchSeason,
    sourcePage: entry.sourcePage,
    sourceRecommendationNumber: entry.sourceRecommendationNumber,
    verificationStatus: entry.verificationStatus,
  }));

  if (matched.length === 0) {
    return {
      promptContext: "PDKV Joint AGRESCO 2026 check: no indexed 2025-26 record matched every supplied crop, location, season, irrigation, soil, stage and crop-sequence condition. Do not invent a match or claim PDKV support for this farm.",
      matchedRecommendations,
    };
  }

  const records = matched.map((entry) => [
    "- " + entry.title + " (" + entry.kind + ")",
    "Applicability: " + entry.applicability,
    "Why matched: " + entry.matchReason,
    "Farmer-facing evidence summary: " + entry.farmerGuidance,
    "Source: " + SOURCE_URL + " (" + entry.sourcePage + ")",
  ].join("\n"));

  return {
    promptContext: [
      "PDKV JOINT AGRESCO 2026 — RESEARCH SEASON 2025-26:",
      "Only the records below match the supplied farmer and farm details:",
      ...records,
      "The official document reports approval at the 54th Joint Agricultural Research and Development Committee meeting held 8–11 September 2025.",
      "The index includes all 76 numbered recommendations from the crop-production technology list plus seven released-variety entries. Some records concern livestock, food processing, machinery or enterprise development rather than direct field prescriptions.",
      "Do not add numeric fertilizer rates, pesticide/herbicide doses, spray concentrations or chemical application schedules from these source records to the farmer-facing answer. Those must first pass a deterministic prescription workflow, current label verification and applicable soil/crop-condition checks.",
      "Never describe a variety's reported yield potential as a guaranteed result.",
      "Do not use variety-release records as proof that the crop itself is suitable for planting. They identify a variety only after the crop has been selected.",
      "Do not generalize a crop-sequence, irrigation, district, season or production-system recommendation beyond its matched conditions.",
    ].join("\n\n"),
    matchedRecommendations,
  };
}

export const PDKV_AGRESCO_2026_SOURCE_URL = SOURCE_URL;
export const PDKV_AGRESCO_2026_OFFICIAL_CROP_TECH_RECOMMENDATION_COUNT = 76;
export const PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT = ENTRIES.length;
const INDEXED_NUMBERED_RECOMMENDATIONS = new Set(
  ENTRIES.map((entry) => entry.sourceRecommendationNumber)
    .filter((number): number is number => typeof number === "number"),
);
export const PDKV_AGRESCO_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT = INDEXED_NUMBERED_RECOMMENDATIONS.size;
export const PDKV_AGRESCO_2026_MISSING_RECOMMENDATION_NUMBERS = Array.from(
  { length: PDKV_AGRESCO_2026_OFFICIAL_CROP_TECH_RECOMMENDATION_COUNT },
  (_, index) => index + 1,
).filter((number) => !INDEXED_NUMBERED_RECOMMENDATIONS.has(number));
