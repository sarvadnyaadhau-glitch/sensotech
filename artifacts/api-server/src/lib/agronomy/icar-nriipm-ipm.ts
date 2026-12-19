/**
 * Curated, source-linked ICAR-NRIIPM integrated pest-management references.
 *
 * Only non-chemical / cultural / mechanical / biological practices are exposed
 * to the farmer-facing model. Location-specific field trials are strictly
 * gated; evidence from another agro-ecology is reference-only.
 */

export const ICAR_NRIIPM_IPM_SOURCE_URL =
  "https://www.nriipm.res.in/ipmmodules.aspx";
export const ICAR_NRIIPM_TECHNOLOGIES_URL =
  "https://www.nriipm.res.in/technologies.aspx";
export const ICAR_PUSA_MANGO_IPM_URL =
  "https://nriipm.res.in/pusa/p/crop-stage-wise-ipm-457.html";
export const ICAR_IPM_PRINCIPLES_URL =
  "https://icar.org.in/en/integrated-pest-management-sustainable-approach-responsible-pest-management";

export type IpmMatchType =
  | "local-validation"
  | "regional-reference"
  | "general-guide";

export type IpmSourceReference = {
  id: string;
  title: string;
  crop: string;
  studyLocation: string;
  studyPeriod: string;
  matchType: IpmMatchType;
  applicability: string;
  sourceLabel: string;
  sourceUrl: string;
  farmerGuidance: string;
};

export type IpmContext = {
  available: boolean;
  sourceUrl: string;
  principlesSourceUrl: string;
  retrievedAt: string;
  localModules: IpmSourceReference[];
  regionalReferences: IpmSourceReference[];
  generalGuides: IpmSourceReference[];
  promptContext: string;
  notice: string;
};

type IpmModule = Omit<IpmSourceReference, "matchType"> & {
  cropAliases: string[];
  locationAliases: string[];
  farmerGuidance: string;
};

const MODULES: IpmModule[] = [
  {
    id: "nriipm-cotton-jalna-2018-2022",
    title: "Cotton IPM with emphasis on pink bollworm",
    crop: "Cotton",
    cropAliases: ["cotton", "kapas", "कापूस", "कपास"],
    studyLocation: "Wakhari and Jalna/Badnapur cluster, Jalna district, Maharashtra",
    locationAliases: ["jalna", "badnapur", "wakhari"],
    studyPeriod: "2018–2022",
    applicability:
      "Farmer-participatory cotton IPM validation in Wakhari and adjoining villages of Jalna district. The source describes a central-zone module; this implementation only treats the named Jalna locations as a local match.",
    sourceLabel: "ICAR-NRIIPM — Cotton IPM technology with major focus on pink bollworm",
    sourceUrl: "https://www.nriipm.res.in/NCIPMPDFs/Technology/CottonPinkBollworm.pdf",
    farmerGuidance:
      "The Jalna cotton module combines crop hygiene, timely field monitoring, suitable border crops and intercrops for natural-enemy conservation, pheromone-based pest monitoring, removal of fallen or infested squares/flowers/bolls, conservation or augmentation of beneficial insects, and destruction of crop residues after harvest. Confirm crop stage and local PDKV advice before adapting any practice. This is not a pesticide schedule.",
  },
  {
    id: "nriipm-onion-pune-validation",
    title: "IPM validation in bulb onion",
    crop: "Onion",
    cropAliases: ["onion", "bulb onion", "कांदा", "प्याज"],
    studyLocation: "Wadgaon Sahani (Rabi) and Khairewad (Kharif), Pune district, Maharashtra",
    locationAliases: ["pune", "wadgaon sahani", "khairewad"],
    studyPeriod: "Not stated on the public project page",
    applicability:
      "The public ICAR-NRIIPM project page reports validation over 10 ha in named Pune district villages. It does not publish the full practice list on that page.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The official page confirms onion IPM validation in Pune district, but the public entry does not describe the individual field practices. Do not invent or infer an onion spray, trap, seed-treatment or input schedule from the outcome summary. Use the reference as evidence that a local IPM programme was tested, and obtain the current local package from the relevant university or KVK.",
  },
  {
    id: "nriipm-chickpea-jhansi-jalaun-2018-2022",
    title: "IPM validation in chickpea",
    crop: "Chickpea",
    cropAliases: ["chickpea", "gram", "chana", "bengal gram", "चना", "हरभरा"],
    studyLocation: "Six villages with KVK Jhansi and KVK Jalaun, Bundelkhand, Uttar Pradesh",
    locationAliases: ["jhansi", "jalaun", "bundelkhand"],
    studyPeriod: "2018–2022",
    applicability:
      "Farmer-participatory validation in six named Bundelkhand villages. The module is locally matched only when the supplied location identifies Jhansi, Jalaun or Bundelkhand.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The validated chickpea programme included pest monitoring with pheromone traps, bird perches to support predatory birds, and microbial biological-control options. These are research-backed components from the stated Bundelkhand programme, not a blanket prescription; confirm local pest presence, crop stage and current KVK guidance before use.",
  },
  {
    id: "nriipm-pigeonpea-kaushambi-2022-2025",
    title: "IPM validation in pigeonpea",
    crop: "Pigeonpea / Tur",
    cropAliases: ["pigeonpea", "pigeon pea", "tur", "arhar", "तूर", "अरहर"],
    studyLocation: "Five villages with KVK Kaushambi, Uttar Pradesh",
    locationAliases: ["kaushambi", "kausambhi"],
    studyPeriod: "2022–2025",
    applicability:
      "Farmer-field programme in Kaushambi district, Uttar Pradesh. The public page reports outcomes but does not give a complete farmer-ready practice schedule.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The public source reports a pigeonpea IPM field programme monitoring pod-borer complex and diseases, but it does not provide a complete field practice schedule in the visible project entry. Use it as regional research context only; do not infer a spray or treatment schedule.",
  },
  {
    id: "nriipm-greengram-blackgram-jhansi-jalaun-2020-2022",
    title: "IPM validation in green gram and black gram",
    crop: "Green gram / Black gram",
    cropAliases: ["green gram", "greengram", "mung", "moong", "black gram", "blackgram", "urd", "urad", "मूग", "उडीद"],
    studyLocation: "KVK Jhansi and KVK Jalaun, Uttar Pradesh",
    locationAliases: ["jhansi", "jalaun", "bundelkhand"],
    studyPeriod: "2020–2022",
    applicability:
      "Farmer-participatory programme in villages associated with KVK Jhansi and KVK Jalaun. Local match is restricted to these stated districts/region.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The validated programme used disease-tolerant cultivars, biological soil/seed-health components, sticky and pheromone traps, light-based monitoring/trapping, and bird perches. Treat these as components tested in the stated Bundelkhand programme; ask the local KVK which components suit the current crop and pest pressure.",
  },
  {
    id: "nriipm-maize-udaipur-2022-2024",
    title: "IPM validation in maize, including fall armyworm",
    crop: "Maize",
    cropAliases: ["maize", "corn", "मक्का", "मका"],
    studyLocation: "Farmer-participatory study, Udaipur, Rajasthan",
    locationAliases: ["udaipur", "rajasthan"],
    studyPeriod: "2022–2024",
    applicability:
      "The public project page reports maize IPM outcomes from Udaipur, Rajasthan. It does not enumerate a complete field practice schedule.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The public source reports a maize IPM validation programme that monitored fall armyworm, stem borers and foliar diseases, with farmer training in pest identification, natural-enemy conservation and ETL-based decisions. The public entry does not provide a complete field protocol; obtain current local recommendations before acting.",
  },
  {
    id: "nriipm-basmati-rice-haryana-up-2020-2024",
    title: "IPM validation in basmati rice",
    crop: "Basmati rice",
    cropAliases: ["basmati rice", "basmati", "rice", "paddy", "धान", "भात"],
    studyLocation: "Nidana/Rohtak, Haryana; Etawah and Gautam Budh Nagar, Uttar Pradesh",
    locationAliases: ["rohtak", "nidana", "etawah", "gautam budh nagar", "bambawad"],
    studyPeriod: "2020–2024",
    applicability:
      "The publicly described trials are basmati-rice programmes in Haryana and Uttar Pradesh. Do not generalize them to non-basmati rice or other production zones.",
    sourceLabel: "ICAR-NRIIPM — Integrated Pest Management Modules",
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    farmerGuidance:
      "The official source documents basmati-rice IPM trials that emphasize pest and disease monitoring, conservation of natural enemies, good agricultural practices and minimizing unnecessary pesticide applications. Treat this as evidence from the named basmati-rice locations, not a local package for other rice systems.",
  },
];

const MANGO_GUIDE: IpmSourceReference = {
  id: "icar-nriipm-pusa-mango-stage-wise-ipm",
  title: "Crop-stage-wise IPM guide for mango",
  crop: "Mango",
  studyLocation: "ICAR-NRIIPM PUSA knowledge portal; no trial location stated on this page",
  studyPeriod: "Publication date not stated on the page",
  matchType: "general-guide",
  applicability:
    "A public mango IPM reference guide. It is not a dated, district-specific field validation or a substitute for local horticulture advice.",
  sourceLabel: "ICAR-NRIIPM PUSA — Crop Stage-wise IPM",
  sourceUrl: ICAR_PUSA_MANGO_IPM_URL,
  farmerGuidance:
    "For mango, the public guide describes orchard hygiene, removal of weeds and diseased or insect-damaged plant parts, hand removal of visible pests where practical, protection of natural enemies, and use of monitoring traps where recommended for the identified pest. Match any action to the actual pest and crop stage; do not use the page's chemical-control instructions or numeric input rates.",
};

const IPM_NOTICE =
  "ICAR-NRIIPM field modules are crop- and location-specific. A result from another district/state is research context only, not a local prescription. Verify pest identity, crop stage and current PDKV/KVK/CROPSAP advice before action.";

function normalize(value: string): string {
  return value
    .toLowerCase()
    .replace(/[–—]/g, "-")
    .replace(/[^a-z0-9\u0900-\u097f]+/g, " ")
    .trim()
    .replace(/\s+/g, " ");
}

function containsAlias(value: string, aliases: string[]): boolean {
  const normalized = normalize(value);
  return aliases.some((alias) => {
    const term = normalize(alias);
    return term.length > 0 && (" " + normalized + " ").includes(" " + term + " ");
  });
}

function cropMatches(crop: string, aliases: string[]): boolean {
  return containsAlias(crop, aliases);
}

function locationMatches(location: string, aliases: string[]): boolean {
  return containsAlias(location, aliases);
}

export function buildIpmContext(input: {
  crop: string;
  location: string;
}): IpmContext {
  const crop = input.crop.trim();
  const location = input.location.trim();
  const cropModules = MODULES.filter((item) => cropMatches(crop, item.cropAliases));
  const localModules: IpmSourceReference[] = [];
  const regionalReferences: IpmSourceReference[] = [];

  for (const item of cropModules) {
    const reference: IpmSourceReference = {
      ...item,
      matchType: locationMatches(location, item.locationAliases)
        ? "local-validation"
        : "regional-reference",
    };
    if (reference.matchType === "local-validation") {
      localModules.push(reference);
    } else {
      regionalReferences.push(reference);
    }
  }

  const generalGuides: IpmSourceReference[] =
    cropMatches(crop, ["mango", "आंबा"]) ? [MANGO_GUIDE] : [];

  const promptParts = [
    "ICAR general IPM principle: prevent pest build-up, monitor the field regularly, identify the pest before acting, prioritize compatible cultural, physical, mechanical and biological approaches, conserve beneficial organisms, and use chemical controls only when genuinely necessary under current official recommendations.",
    "Never diagnose a pest from crop name or satellite imagery alone. Ask for clear field observations or a photo and check current CROPSAP/SAU/KVK surveillance where available.",
    "Never output pesticide or fungicide product names, active ingredients, doses, concentrations, tank mixes, spray intervals or chemical treatment schedules from this IPM context.",
  ];

  for (const item of localModules) {
    promptParts.push(
      "LOCAL ICAR-NRIIPM FIELD VALIDATION — " + item.title + ". " +
      "Location: " + item.studyLocation + ". Period: " + item.studyPeriod + ". " +
      "Applicability: " + item.applicability + " " + item.farmerGuidance,
    );
  }

  for (const item of generalGuides) {
    promptParts.push(
      "CROP GUIDE — " + item.title + ". " + item.applicability + " " + item.farmerGuidance,
    );
  }

  if (regionalReferences.length > 0) {
    promptParts.push(
      "NON-LOCAL RESEARCH REFERENCES (NOT LOCAL RECOMMENDATIONS): " +
      regionalReferences.map((item) =>
        item.title + " — " + item.studyLocation + " (" + item.studyPeriod + "). " + item.applicability,
      ).join(" | "),
      "Do not transfer practices, timing, trap density, biological-control rates or trial results from these other regions to this farm.",
    );
  }

  if (!crop || crop.toLowerCase() === "not confirmed") {
    promptParts.push("No crop-specific ICAR-NRIIPM module was selected because the crop is not confirmed.");
  } else if (localModules.length === 0 && generalGuides.length === 0) {
    promptParts.push("No location-matched ICAR-NRIIPM practice module was found for this crop and supplied location.");
  }

  const references = [...localModules, ...generalGuides, ...regionalReferences];
  return {
    available: references.length > 0,
    sourceUrl: ICAR_NRIIPM_IPM_SOURCE_URL,
    principlesSourceUrl: ICAR_IPM_PRINCIPLES_URL,
    retrievedAt: new Date().toISOString(),
    localModules,
    regionalReferences,
    generalGuides,
    promptContext: promptParts.join("\n"),
    notice: IPM_NOTICE,
  };
}
