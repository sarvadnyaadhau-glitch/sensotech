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
 * This module indexes a deliberately selected first tranche of crop varieties
 * and agronomy practices. It is NOT the complete 76-item document.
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
  kind: "variety" | "crop-practice" | "nutrient-management" | "cropping-system";
  applicability: string;
  matchReason: string;
  sourceLabel: string;
  sourceUrl: string;
  approvalYear: 2026;
  researchSeason: "2025-26";
  sourcePage: string;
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
    verificationStatus: SOURCE_VERIFICATION,
    cropAliases: ["lemongrass", "lemon grass", "गवती चहा"],
    farmerGuidance: "PDKV's Joint AGRESCO 2026 document includes a lemongrass practice with organic compost, nutrient replenishment after harvest and a post-harvest growth-management treatment. Confirm the current package and product label before application.",
    sourceDetail: "The source lists 1.25 t/ha PDKV compost NPS compost and 75:25:40 kg N:P2O5:K2O/ha annually, with 25 kg N after each harvest; it also lists 100 ppm GA 30 days after each harvest.",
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
      "This module is a first tranche, not the full 76 crop-production recommendations.",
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
