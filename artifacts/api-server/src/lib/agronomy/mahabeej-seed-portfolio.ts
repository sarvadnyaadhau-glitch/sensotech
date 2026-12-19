/**
 * MAHABEEJ / Maharashtra State Seeds Corporation Ltd (MSSCL)
 * official R&D portfolio and seed-catalogue references.
 *
 * Source pages display a website last-update date of 15 September 2025.
 * These records are historical catalogue/product references, NOT live stock,
 * dealer inventory, lot certification, seed-tag verification or a substitute
 * for current university/district crop recommendations.
 */

export const MAHABEEJ_FAQ_SOURCE_URL = "https://www.mahabeej.co.in/faqs-bio-fertilizers-";
export const MAHABEEJ_RND_SOURCE_URL = "https://www.mahabeej.co.in/research-and-development-";
export const MAHABEEJ_CATALOGUE_UPDATED_AT = "2025-09-15";

export type MahabeejVarietyReference = {
  id: string;
  crop: string;
  variety: string;
  productType: "hybrid" | "variety";
  cropDurationDays: { min: number; max: number } | null;
  season: "Kharif" | null;
  applicabilityNote: string;
  traits: string[];
  releaseStatus: "released-and-notified" | "MSSCL-research-product" | "MSSCL-product-reference";
  sourceUrl: string;
  sourcePage: string;
  verificationStatus: string;
};

type MahabeejEntry = MahabeejVarietyReference & { cropAliases: string[]; varietyAliases: string[] };

export type MahabeejSource = {
  available: boolean;
  districtOrState: string | null;
  catalogueUpdatedAt: string;
  sourceUrl: string;
  researchSourceUrl: string;
  references: MahabeejVarietyReference[];
  notice: string;
};

export type MahabeejContext = {
  source: MahabeejSource;
  promptContext: string;
};

const MAHARASHTRA_DISTRICTS = [
  "akola", "amravati", "buldana", "buldhana", "washim", "yavatmal", "wardha",
  "nagpur", "bhandara", "gondia", "gadchiroli", "chandrapur", "dhule", "jalgaon",
  "nashik", "ahmednagar", "ahilyanagar", "pune", "satara", "solapur", "sangli",
  "kolhapur", "thane", "palghar", "raigad", "ratnagiri", "sindhudurg",
  "chhatrapati sambhajinagar", "sambhajinagar", "aurangabad", "jalna", "beed",
  "latur", "osmanabad", "dharashiv", "nanded", "parbhani", "hingoli"
];

const COMMON_VERIFICATION =
  "MSSCL's official website lists this as an R&D/product reference. Website footer states last update 2025-09-15. Current stock, lot quality, seed tag, notified zone and dealer availability have not been checked.";

const ENTRIES: MahabeejEntry[] = [
  {
    id: "mahabeej-sorghum-727",
    crop: "Sorghum (Jowar)",
    cropAliases: ["sorghum", "jowar", "ज्वारी", "ज्वार"],
    variety: "Mahabeej-727 (CSH-56)",
    varietyAliases: ["mahabeej 727", "csh 56"],
    productType: "hybrid",
    cropDurationDays: { min: 114, max: 117 },
    season: "Kharif",
    applicabilityNote: "MSSCL page states recommendation for Maharashtra and Madhya Pradesh during Kharif.",
    traits: ["Yellowish-white grain", "Source-reported grain yield range: 42–46 q/ha", "Source-reported fodder yield range: 129–146 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_RND_SOURCE_URL,
    sourcePage: "Research and Development — Mahabeej-727 (CSH-56)",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-sorghum-704",
    crop: "Sorghum (Jowar)",
    cropAliases: ["sorghum", "jowar", "ज्वारी", "ज्वार"],
    variety: "Mahabeej-704 (SPH-1737)",
    varietyAliases: ["mahabeej 704", "sph 1737"],
    productType: "hybrid",
    cropDurationDays: { min: 105, max: 113 },
    season: "Kharif",
    applicabilityNote: "MSSCL FAQ says its own sorghum research hybrids are suitable for Kharif; R&D page says this hybrid is suitable in Maharashtra during Kharif.",
    traits: ["Pearly-white grain", "Source-reported grain yield range: 37–49 q/ha", "Source-reported fodder yield range: 135–155 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_RND_SOURCE_URL,
    sourcePage: "Research and Development — Mahabeej-704 (SPH-1737)",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-sorghum-7",
    crop: "Sorghum (Jowar)",
    cropAliases: ["sorghum", "jowar", "ज्वारी", "ज्वार"],
    variety: "Mahabeej-7",
    varietyAliases: ["mahabeej 7"],
    productType: "hybrid",
    cropDurationDays: { min: 110, max: 115 },
    season: "Kharif",
    applicabilityNote: "MSSCL FAQ lists it among its own sorghum research hybrids and states those hybrids are suitable for Kharif.",
    traits: ["Pearly-white grain", "Source-reported grain yield range: 46–50 q/ha", "Source-reported fodder yield range: 120–150 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_RND_SOURCE_URL,
    sourcePage: "Research and Development — Mahabeej-7",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-sorghum-bhagyalaxmi-296",
    crop: "Sorghum (Jowar)",
    cropAliases: ["sorghum", "jowar", "ज्वारी", "ज्वार"],
    variety: "Bhagyalaxmi-296",
    varietyAliases: ["bhagyalaxmi 296"],
    productType: "hybrid",
    cropDurationDays: { min: 105, max: 110 },
    season: "Kharif",
    applicabilityNote: "MSSCL FAQ lists it among its own sorghum research hybrids and states those hybrids are suitable for Kharif.",
    traits: ["Pearly-white grain", "Source-reported grain yield range: 55–60 q/ha", "Source-reported fodder yield range: 130–160 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — sorghum research hybrids",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-maize-uday",
    crop: "Maize",
    cropAliases: ["maize", "corn", "makka", "मका", "मक्का"],
    variety: "Uday (MAHABEEJ-1114)",
    varietyAliases: ["uday", "mahabeej 1114"],
    productType: "hybrid",
    cropDurationDays: { min: 95, max: 100 },
    season: "Kharif",
    applicabilityNote: "MSSCL FAQ identifies Uday as its own research hybrid, suitable for Kharif in Maharashtra, and says it is released and notified.",
    traits: ["Yellow-orange, semi-dent grain", "Source-reported yield range: 70–90 q/ha"],
    releaseStatus: "released-and-notified",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — maize Uday; Research and Development — Uday",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-bajra-1005",
    crop: "Pearl millet (Bajra)",
    cropAliases: ["pearl millet", "bajra", " बाजरी", "बाजरा"],
    variety: "Mahabeej-1005",
    varietyAliases: ["mahabeej 1005"],
    productType: "hybrid",
    cropDurationDays: { min: 78, max: 82 },
    season: "Kharif",
    applicabilityNote: "MSSCL FAQ identifies Mahabeej-1005 as its own pearl-millet hybrid and says it is released and notified.",
    traits: ["Grey, bold grain", "Source-reported yield range: 25–30 q/ha"],
    releaseStatus: "released-and-notified",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — pearl millet; Research and Development — Hy. Bajra 1005",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-moong-utkarsha",
    crop: "Green gram (Moong)",
    cropAliases: ["green gram", "moong", "mung", "mungbean", "मूग", "मूंग"],
    variety: "Utkarsha",
    varietyAliases: ["utkarsha", "utkarsh"],
    productType: "variety",
    cropDurationDays: { min: 68, max: 74 },
    season: null,
    applicabilityNote: "MSSCL FAQ identifies Utkarsha as one of its two own green-gram research varieties.",
    traits: ["Shiny, bold grains", "Source-reported yield range: 12–15 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — green-gram research varieties; Research and Development — Moog Utkarsha",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-moong-unnati",
    crop: "Green gram (Moong)",
    cropAliases: ["green gram", "moong", "mung", "mungbean", "मूग", "मूंग"],
    variety: "Unnati",
    varietyAliases: ["unnati"],
    productType: "variety",
    cropDurationDays: { min: 60, max: 65 },
    season: null,
    applicabilityNote: "MSSCL FAQ identifies Unnati as one of its two own green-gram research varieties.",
    traits: ["Medium-sized, shiny grains", "Source-reported yield range: 10–12 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — green-gram research varieties; Research and Development — Moog Unnati",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-urad-vijay",
    crop: "Black gram (Udid)",
    cropAliases: ["black gram", "blackgram", "urad", "urd", "udid", "उडीद"],
    variety: "Vijay",
    varietyAliases: ["vijay"],
    productType: "variety",
    cropDurationDays: { min: 68, max: 73 },
    season: null,
    applicabilityNote: "MSSCL FAQ identifies Vijay as one of its two own black-gram research varieties.",
    traits: ["Shiny grain", "Source-reported 1000-grain weight: 48–50 g"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — black-gram research varieties; Research and Development — Udid Vijay",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-urad-mu44",
    crop: "Black gram (Udid)",
    cropAliases: ["black gram", "blackgram", "urad", "urd", "udid", "उडीद"],
    variety: "MU-44",
    varietyAliases: ["mu 44", "mu-44"],
    productType: "variety",
    cropDurationDays: { min: 74, max: 76 },
    season: null,
    applicabilityNote: "MSSCL FAQ identifies MU-44 as one of its two own black-gram research varieties.",
    traits: ["Shiny grain", "Source-reported yield range: 12–15 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — black-gram research varieties; Research and Development — Udid MU-44",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-tur-mpv106",
    crop: "Pigeon pea (Tur)",
    cropAliases: ["pigeon pea", "pigeonpea", "tur", "toor", "arhar", "तूर"],
    variety: "MPV-106",
    varietyAliases: ["mpv 106"],
    productType: "variety",
    cropDurationDays: { min: 170, max: 180 },
    season: null,
    applicabilityNote: "MSSCL FAQ says the corporation released this pigeon-pea variety; verify its notified zone and current local package before selection.",
    traits: ["Source-reported moderate resistance to wilt", "Source-reported yield range: 15–20 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — pigeon pea; Research and Development — Tur MPV-106",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-cotton-nhh44",
    crop: "Cotton",
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    variety: "NHH-44 BGII",
    varietyAliases: ["nhh 44", "nhh-44"],
    productType: "hybrid",
    cropDurationDays: { min: 150, max: 160 },
    season: null,
    applicabilityNote: "MSSCL FAQ says this corporation hybrid is suitable for rainfed areas of Maharashtra; confirm the applicable current cotton and trait regulations before use.",
    traits: ["Source-reported staple length: 26–27 mm", "Source-reported yield range: 23–24 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — Bt cotton hybrids; Research and Development — NHH-44 BGII",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-cotton-pkvhy2",
    crop: "Cotton",
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    variety: "PKV Hy-2 BGII",
    varietyAliases: ["pkv hy 2", "pkv hybrid 2", "pkv hy-2"],
    productType: "hybrid",
    cropDurationDays: { min: 170, max: 180 },
    season: null,
    applicabilityNote: "MSSCL FAQ says this corporation hybrid is suitable for rainfed areas of Maharashtra; confirm the applicable current cotton and trait regulations before use.",
    traits: ["Source-reported staple length: 26–27 mm", "Source-reported yield range: 23–24 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — Bt cotton hybrids; Research and Development — PKV Hy-2 BGII",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-cotton-124",
    crop: "Cotton",
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    variety: "Mahabeej-124 BG-II",
    varietyAliases: ["mahabeej 124", "mahabeej-124"],
    productType: "hybrid",
    cropDurationDays: { min: 150, max: 150 },
    season: null,
    applicabilityNote: "MSSCL product page says suitable for rainfed areas of Maharashtra; verify current cotton and trait regulations and the seed tag.",
    traits: ["Source-reported boll weight: about 4.5 g", "Source-reported fibre length: 28–29 mm", "Source-reported yield: 25 q/ha"],
    releaseStatus: "MSSCL-product-reference",
    sourceUrl: "https://www.mahabeej.co.in/cereals?id=8",
    sourcePage: "BT Cotton product catalogue — Mahabeej-124 BG-II",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-sunflower-bhaskar",
    crop: "Sunflower",
    cropAliases: ["sunflower", "surajmukhi", "सूर्यफूल"],
    variety: "Bhaskar",
    varietyAliases: ["bhaskar"],
    productType: "hybrid",
    cropDurationDays: { min: 80, max: 85 },
    season: null,
    applicabilityNote: "MSSCL FAQ identifies Bhaskar as its own research sunflower hybrid; no zone or season is specified in the FAQ.",
    traits: ["Source-reported yield range: 10–15 q/ha", "Dwarf plant type"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — sunflower hybrid; Research and Development — Bhaskar",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-okra-tanvi",
    crop: "Okra (Bhendi)",
    cropAliases: ["okra", "bhendi", "lady finger", "bhindi", "भेंडी", "भिंडी"],
    variety: "Tanvi",
    varietyAliases: ["tanvi"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Tanvi as its hybrid okra product; no district, season or maturity package is stated in the FAQ.",
    traits: ["Green fruit", "Source-reported yield range: 225–250 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products; Research and Development — Bhendi Tanvi",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-brinjal-jayant",
    crop: "Brinjal",
    cropAliases: ["brinjal", "eggplant", "baingan", "वांगी", "बैंगन"],
    variety: "Jayant",
    varietyAliases: ["jayant"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Jayant as its hybrid brinjal product; no district or season is specified in the FAQ.",
    traits: ["First picking: 60–65 days", "Oval, green fruit with light-green patches", "Source-reported yield range: 250–300 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products; Research and Development — Brinjal Jayant",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-brinjal-yashwant",
    crop: "Brinjal",
    cropAliases: ["brinjal", "eggplant", "baingan", "वांगी", "बैंगन"],
    variety: "Yashwant",
    varietyAliases: ["yashwant"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Yashwant as its hybrid brinjal product; no district or season is specified in the FAQ.",
    traits: ["First picking: 65–70 days", "Oval, shiny-purple fruit", "Source-reported yield range: 300–350 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products; Research and Development — Brinjal Yashwant",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-ridgegourd-aishwarya",
    crop: "Ridge gourd",
    cropAliases: ["ridge gourd", "turai", "dodka", "दोडका"],
    variety: "Aishwarya",
    varietyAliases: ["aishwarya"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Aishwarya as its hybrid ridge-gourd product; no district or season is specified in the FAQ.",
    traits: ["First picking: 55–60 days", "Uniform, thin, green fruits", "Source-reported yield range: 150–200 q/ha"],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products; Research and Development — Ridge gourd Aishwarya",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-spongegourd-divyanka",
    crop: "Sponge gourd",
    cropAliases: ["sponge gourd", "ghosali", "gilki", "घोसाळी", "गिलकी"],
    variety: "Divyanka",
    varietyAliases: ["divyanka"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Divyanka as its hybrid sponge-gourd product; no district or season is specified in the FAQ.",
    traits: [],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-bottlegourd-ishwar",
    crop: "Bottle gourd",
    cropAliases: ["bottle gourd", "lauki", "dudhi", "दुधी", "लौकी"],
    variety: "Ishwar",
    varietyAliases: ["ishwar"],
    productType: "hybrid",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Ishwar as its hybrid bottle-gourd product; no district or season is specified in the FAQ.",
    traits: [],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-cowpea-parvati",
    crop: "Cowpea",
    cropAliases: ["cowpea", "chawli", "lobia", "चवळी", "लोबिया"],
    variety: "Parvati",
    varietyAliases: ["parvati"],
    productType: "variety",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Parvati as its cowpea variety product; no district or season is specified in the FAQ.",
    traits: [],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products",
    verificationStatus: COMMON_VERIFICATION,
  },
  {
    id: "mahabeej-clustergbean-gauri",
    crop: "Cluster bean",
    cropAliases: ["cluster bean", "clusterbean", "guar", "गवार"],
    variety: "Gauri",
    varietyAliases: ["gauri"],
    productType: "variety",
    cropDurationDays: null,
    season: null,
    applicabilityNote: "MSSCL FAQ lists Gauri as its cluster-bean variety product; no district or season is specified in the FAQ.",
    traits: [],
    releaseStatus: "MSSCL-research-product",
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    sourcePage: "MSSCL FAQ — vegetable products",
    verificationStatus: COMMON_VERIFICATION,
  },
];

function normalize(value: string): string {
  return value.toLowerCase().replace(/[–—]/g, "-").replace(/[^a-z0-9\u0900-\u097f]+/g, " ").trim().replace(/\s+/g, " ");
}

function hasPhrase(haystack: string, phrase: string): boolean {
  const text = " " + normalize(haystack) + " ";
  const needle = " " + normalize(phrase) + " ";
  return text.includes(needle);
}

function isMaharashtraLocation(location: string): boolean {
  const normalized = normalize(location);
  if (!normalized) return false;
  return hasPhrase(normalized, "maharashtra") || MAHARASHTRA_DISTRICTS.some((district) => hasPhrase(normalized, district));
}

function unavailableSource(districtOrState: string | null): MahabeejSource {
  return {
    available: false,
    districtOrState,
    catalogueUpdatedAt: MAHABEEJ_CATALOGUE_UPDATED_AT,
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    researchSourceUrl: MAHABEEJ_RND_SOURCE_URL,
    references: [],
    notice: "MAHABEEJ references are restricted to Maharashtra farm locations and require a matching crop. No current stock or dealer availability is inferred.",
  };
}

export function buildMahabeejContext(input: { crop: string; location: string; question?: string }): MahabeejContext {
  const locationIsMaharashtra = isMaharashtraLocation(input.location);
  if (!locationIsMaharashtra) {
    const source = unavailableSource(null);
    return { source, promptContext: "MAHABEEJ source check: farm location is not confirmed within Maharashtra. Do not use this Maharashtra-specific portfolio as a recommendation." };
  }

  const query = [input.crop, input.question ?? ""].filter(Boolean).join(" ");
  const matched = ENTRIES.filter((entry) =>
    entry.cropAliases.some((alias) => hasPhrase(query, alias)) ||
    entry.varietyAliases.some((alias) => hasPhrase(query, alias)),
  );

  const source: MahabeejSource = {
    available: matched.length > 0,
    districtOrState: "Maharashtra",
    catalogueUpdatedAt: MAHABEEJ_CATALOGUE_UPDATED_AT,
    sourceUrl: MAHABEEJ_FAQ_SOURCE_URL,
    researchSourceUrl: MAHABEEJ_RND_SOURCE_URL,
    references: matched.map(({ cropAliases: _cropAliases, varietyAliases: _varietyAliases, ...reference }) => ({ ...reference, traits: [...reference.traits] })),
    notice: matched.length
      ? "Official MSSCL/Mahabeej R&D portfolio references. Website last-update date: 2025-09-15. This is not a current stock feed, lot-quality check, dealer inventory or a farm-specific variety recommendation. Verify current seed tag, notified zone, crop season and local university/KVK package before choosing."
      : "No Mahabeej portfolio item matched the supplied crop/question. Do not invent a variety or substitute a similar crop.",
  };

  const promptContext = matched.length
    ? [
        "MAHABEEJ / MSSCL OFFICIAL R&D PORTFOLIO REFERENCES (Maharashtra):",
        `The MSSCL site footer states its last update as ${MAHABEEJ_CATALOGUE_UPDATED_AT}. Use these entries only if the farmer is asking about seed varieties, seed options or the listed variety itself.`,
        ...matched.map((entry) => [
          `- ${entry.variety} — crop: ${entry.crop}; type: ${entry.productType}.`,
          entry.cropDurationDays ? `  Site-reported crop duration: ${entry.cropDurationDays.min === entry.cropDurationDays.max ? entry.cropDurationDays.min : entry.cropDurationDays.min + "-" + entry.cropDurationDays.max} days.` : "",
          entry.season ? `  Site-reported season: ${entry.season}.` : "",
          `  Source-reported notes: ${entry.traits.join("; ") || "No detailed trait data indexed"}.`,
          `  Applicability note: ${entry.applicabilityNote}`,
          `  Source: ${entry.sourceUrl} (${entry.sourcePage}).`,
        ].filter(Boolean).join("\n")),
        "STRICT LIMITS: treat these as dated official portfolio references only, not proof of current seed availability, current stock, seed-lot quality, certification, viability, germination, or farmer/dealer access. Do not state that a seed is currently available. Do not rank varieties or recommend one solely because it appears here.",
        "Do not generalize crop suitability, region, soil, irrigation or season beyond the explicit source note. Before any selection, ask the farmer to verify current notification/zone, seed-tag details, lot date, germination/quality label and the latest district university/KVK package.",
        "Any yield range is a historical/source-reported trial or product-page claim, not an expected farm yield or guarantee. Never promise yield or calculate economics from it.",
        "Never derive fertilizer, pesticide, fungicide or irrigation doses from this catalogue. Do not use it to diagnose soil, pest or disease status.",
      ].filter(Boolean).join("\n\n")
    : "MAHABEEJ: no matching crop/variety entry was supplied. Do not invent a catalogue reference.";

  return { source, promptContext };
}

export function validateMahabeejPortfolio(): { valid: boolean; errors: string[]; count: number } {
  const errors: string[] = [];
  const ids = ENTRIES.map((entry) => entry.id);
  if (new Set(ids).size !== ids.length) errors.push("Mahabeej portfolio IDs must be unique.");
  for (const entry of ENTRIES) {
    if (!entry.crop.trim() || !entry.variety.trim() || !entry.sourceUrl.startsWith("https://")) {
      errors.push(`Invalid required fields for ${entry.id}.`);
    }
    if (entry.cropDurationDays && (
      !Number.isFinite(entry.cropDurationDays.min) ||
      !Number.isFinite(entry.cropDurationDays.max) ||
      entry.cropDurationDays.min <= 0 ||
      entry.cropDurationDays.max < entry.cropDurationDays.min
    )) errors.push(`Invalid crop duration for ${entry.id}.`);
  }
  return { valid: errors.length === 0, errors, count: ENTRIES.length };
}
