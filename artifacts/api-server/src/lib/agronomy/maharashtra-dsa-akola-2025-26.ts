function isAkolaLocation(location: string): boolean {
  const tokens = location.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim().split(/\\s+/);
  return tokens.includes("akola");
}


/**
 * Verified pilot extraction from the Government of Maharashtra DES
 * District Socio-Economic Review of Akola, publication year 2026.
 *
 * This is an annual district/taluka statistical baseline, not a live farm feed.
 * Only the listed, checked fields are exposed. Other DSA tables are deliberately
 * excluded until their rows and units have been independently validated.
 */
export const AKOLA_DSA_2025_26_URL =
  "https://mahaces.maharashtra.gov.in/files/publication/dsa/2025-26/DSA_Akola_2025-26.pdf";
export const MAHARASHTRA_DES_PUBLICATIONS_URL =
  "https://mahaces.maharashtra.gov.in/publications.do?lang=en";

export type AkolaDsaYieldSeries = {
  crop: string;
  unit: "kg/ha";
  sourceTable: "5.5";
  talukaValues: Array<{ taluka: string; value: number }>;
  coverageNote: string;
};

export type AkolaDsaRainfallRow = {
  taluka: string;
  averageRainDays: number;
  averageRainfallMm: number;
  referenceYearRainDays: number;
  referenceYearRainfallMm: number;
  deviationPercent: number;
};

export type AkolaDsaSource = {
  available: boolean;
  district: string | null;
  publicationYear: number | null;
  referenceYear: string | null;
  issueDate: string | null;
  sourceUrl: string;
  sourceTables: Array<{ table: string; coverage: string; printedPage: string }>;
  notIngestedTables: Array<{ table: string; subject: string }>;
  provisional: boolean;
  landUse: {
    totalGeographicalAreaHa: number;
    cultivableAreaHa: number;
    areaSownMoreThanOnceHa: number;
    sourceTable: "5.1";
    printedPage: string;
  } | null;
  cropAreas: Array<{
    category: string;
    areaHa: number;
    sourceTable: "5.2";
    printedPage: string;
  }>;
  cropYields: AkolaDsaYieldSeries[];
  rainfall: AkolaDsaRainfallRow[];
  notice: string;
};

export type AkolaDsaContext = {
  source: AkolaDsaSource;
  promptContext: string;
};

const TALUKA_NAMES = [
  "Telhara",
  "Akot",
  "Balapur",
  "Akola",
  "Murtizapur",
  "Patur",
  "Barshitakli",
] as const;

const CROP_YIELDS: AkolaDsaYieldSeries[] = [
  {
    crop: "Soybean",
    unit: "kg/ha",
    sourceTable: "5.5",
    talukaValues: [
      { taluka: "Telhara", value: 1236.83 },
      { taluka: "Akot", value: 734.46 },
      { taluka: "Balapur", value: 1237.88 },
      { taluka: "Akola", value: 897.56 },
      { taluka: "Murtizapur", value: 761.29 },
      { taluka: "Patur", value: 1182.17 },
      { taluka: "Barshitakli", value: 1382.81 },
    ],
    coverageNote: "All seven Akola talukas in the extracted table rows.",
  },
  {
    crop: "Cotton",
    unit: "kg/ha",
    sourceTable: "5.5",
    talukaValues: [
      { taluka: "Telhara", value: 513.94 },
      { taluka: "Akot", value: 489.19 },
      { taluka: "Balapur", value: 417.8 },
      { taluka: "Akola", value: 335.05 },
      { taluka: "Murtizapur", value: 339.32 },
      { taluka: "Patur", value: 529.02 },
      { taluka: "Barshitakli", value: 502.13 },
    ],
    coverageNote: "All seven Akola talukas in the extracted table rows.",
  },
  {
    crop: "Chickpea (Harbhara)",
    unit: "kg/ha",
    sourceTable: "5.5",
    talukaValues: [
      { taluka: "Telhara", value: 1487.94 },
      { taluka: "Akot", value: 1566.63 },
      { taluka: "Balapur", value: 1410.49 },
      { taluka: "Akola", value: 1181.1 },
      { taluka: "Murtizapur", value: 1400.27 },
      { taluka: "Patur", value: 1306.92 },
      { taluka: "Barshitakli", value: 1127.37 },
    ],
    coverageNote: "All seven Akola talukas in the extracted table rows.",
  },
  {
    crop: "Green gram (Moong)",
    unit: "kg/ha",
    sourceTable: "5.5",
    talukaValues: [
      { taluka: "Balapur", value: 549.2 },
      { taluka: "Akola", value: 222.75 },
      { taluka: "Murtizapur", value: 203 },
      { taluka: "Patur", value: 481.38 },
      { taluka: "Barshitakli", value: 459.25 },
    ],
    coverageNote:
      "Only non-zero rows from the extracted excerpt are listed. Unlisted taluka/crop combinations are not inferred.",
  },
];

const RAINFALL: AkolaDsaRainfallRow[] = [
  { taluka: "Telhara", averageRainDays: 47, averageRainfallMm: 664, referenceYearRainDays: 57, referenceYearRainfallMm: 701, deviationPercent: 5.57 },
  { taluka: "Akot", averageRainDays: 44, averageRainfallMm: 680, referenceYearRainDays: 57, referenceYearRainfallMm: 784, deviationPercent: 15.29 },
  { taluka: "Balapur", averageRainDays: 45, averageRainfallMm: 614, referenceYearRainDays: 51, referenceYearRainfallMm: 629, deviationPercent: 2.44 },
  { taluka: "Akola", averageRainDays: 47, averageRainfallMm: 703, referenceYearRainDays: 53, referenceYearRainfallMm: 660, deviationPercent: -6.12 },
  { taluka: "Murtizapur", averageRainDays: 42, averageRainfallMm: 711, referenceYearRainDays: 54, referenceYearRainfallMm: 801, deviationPercent: 12.66 },
  { taluka: "Patur", averageRainDays: 47, averageRainfallMm: 801, referenceYearRainDays: 50, referenceYearRainfallMm: 851, deviationPercent: 6.24 },
  { taluka: "Barshitakli", averageRainDays: 48, averageRainfallMm: 700, referenceYearRainDays: 54, referenceYearRainfallMm: 738, deviationPercent: 5.43 },
  { taluka: "District average", averageRainDays: 46, averageRainfallMm: 694, referenceYearRainDays: 52, referenceYearRainfallMm: 727.7, deviationPercent: 4.86 },
];

const AVAILABLE_TABLES = [
  { table: "5.1", coverage: "Selected district land-use figures", printedPage: "101" },
  { table: "5.2", coverage: "Selected crop-group area figures only", printedPage: "103" },
  { table: "5.5", coverage: "Selected taluka-wise soybean, cotton, chickpea and green-gram yields", printedPage: "120" },
  { table: "5.9", coverage: "Taluka-wise average and 2025-26 rainfall / rainy days", printedPage: "128" },
] as const;

const NOT_INGESTED_TABLES = [
  { table: "5.3", subject: "Seed distribution" },
  { table: "5.4", subject: "Chemical-fertilizer distribution" },
  { table: "5.6", subject: "Estimated crop production" },
  { table: "5.7", subject: "Micro-irrigation statistics" },
  { table: "5.8", subject: "Agriculture inputs, farmer producer groups and soil-health cards" },
];

function unavailableSource(district: string | null): AkolaDsaSource {
  return {
    available: false,
    district,
    publicationYear: null,
    referenceYear: null,
    issueDate: null,
    sourceUrl: MAHARASHTRA_DES_PUBLICATIONS_URL,
    sourceTables: [],
    notIngestedTables: NOT_INGESTED_TABLES,
    provisional: false,
    landUse: null,
    cropAreas: [],
    cropYields: [],
    rainfall: [],
    notice:
      district === "Akola"
        ? "No verified Akola DES baseline is available in this module."
        : "This pilot contains Akola district data only. No other district is inferred or substituted.",
  };
}

function buildAkolaPrompt(source: AkolaDsaSource): string {
  if (!source.available) {
    return "Maharashtra DES DSA: no verified district baseline is available for this farm location. Do not substitute another district's values.";
  }

  const land = source.landUse!;
  const areaText = source.cropAreas
    .map((item) => `${item.category}: ${item.areaHa} ha`)
    .join("; ");
  const yieldText = source.cropYields
    .map((item) => {
      const values = item.talukaValues
        .map((entry) => `${entry.taluka} ${entry.value} ${item.unit}`)
        .join(", ");
      return `${item.crop} (table ${item.sourceTable}): ${values}. ${item.coverageNote}`;
    })
    .join("\n");
  const rainfallText = source.rainfall
    .map((row) =>
      `${row.taluka}: report average ${row.averageRainfallMm} mm/${row.averageRainDays} days; reference-year ${row.referenceYearRainfallMm} mm/${row.referenceYearRainDays} days; reported deviation ${row.deviationPercent}%`,
    )
    .join("\n");

  return [
    "MAHARASHTRA DES — AKOLA DISTRICT SOCIO-ECONOMIC REVIEW, PUBLICATION YEAR 2026.",
    `Reference year: ${source.referenceYear}. Printed issue date: ${source.issueDate}. The report marks the stated 2025-26 area figures as provisional.`,
    `Source PDF: ${source.sourceUrl}`,
    `Table 5.1 (printed page ${land.printedPage}): total geographical area ${land.totalGeographicalAreaHa} ha; cultivable area ${land.cultivableAreaHa} ha; area brought under cultivation more than once ${land.areaSownMoreThanOnceHa} ha.`,
    `Table 5.2 (printed page 103), selected crop-group area figures: ${areaText}. These are reported district aggregates, not field-specific crop recommendations.`,
    "Table 5.5 (printed page 120), selected crop yield figures in kg/ha:",
    yieldText,
    "Table 5.9 (printed page 128), rainfall history for reference year 2025-26:",
    rainfallText,
    "STRICT USE LIMITS: these are annual district/taluka statistics, not this farmer's plot measurements, live weather, forecast, current pest surveillance or a guarantee of future yield. Use them only as historical/local context when the farmer asks about district crop patterns, past yields or rainfall. Never infer farm-level yield, soil NPK, pH, EC, salinity, soil moisture, disease or pest status from this report.",
    "Never use area or yield statistics to declare a crop suitable for the individual farm. Never convert fertilizer-distribution statistics into fertilizer doses. Do not prescribe fertilizer, pesticide, fungicide, irrigation quantities, schedules or pump runtime from this source.",
    "Extraction coverage is intentionally partial: tables 5.3, 5.4, 5.6, 5.7 and 5.8 are not ingested. Do not invent or paraphrase their values. The full PDF remains the authoritative reference.",
  ].join("\n");
}

export function buildAkolaDsa2025_26Context(location: string): AkolaDsaContext {
  const isAkola = isAkolaLocation(location);
  const district = isAkola ? "Akola" : null;
  if (!isAkola) {
    const source = unavailableSource(district);
    return { source, promptContext: buildAkolaPrompt(source) };
  }

  const source: AkolaDsaSource = {
    available: true,
    district: "Akola",
    publicationYear: 2026,
    referenceYear: "2025-26",
    issueDate: "2026-12-15",
    sourceUrl: AKOLA_DSA_2025_26_URL,
    sourceTables: [...AVAILABLE_TABLES],
    notIngestedTables: [...NOT_INGESTED_TABLES],
    provisional: true,
    landUse: {
      totalGeographicalAreaHa: 549946,
      cultivableAreaHa: 382252.43,
      areaSownMoreThanOnceHa: 85486.76,
      sourceTable: "5.1",
      printedPage: "101",
    },
    cropAreas: [
      { category: "Food-grain crops", areaHa: 123082, sourceTable: "5.2", printedPage: "103" },
      { category: "Pulse crops", areaHa: 103369, sourceTable: "5.2", printedPage: "103" },
      { category: "Cotton", areaHa: 87587, sourceTable: "5.2", printedPage: "103" },
    ],
    cropYields: CROP_YIELDS.map((item) => ({
      ...item,
      talukaValues: item.talukaValues.map((entry) => ({ ...entry })),
    })),
    rainfall: RAINFALL.map((row) => ({ ...row })),
    notice:
      "Annual Akola district baseline for 2025-26. Area figures are marked provisional in the report. This is not a live field reading, current weather or a crop recommendation.",
  };

  return { source, promptContext: buildAkolaPrompt(source) };
}

/** Exported for focused tests and future data-quality monitoring. */
export function validateAkolaDsaPilotData(): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (new Set(TALUKA_NAMES).size !== 7) errors.push("Expected seven unique Akola talukas.");
  if (CROP_YIELDS.some((series) => series.talukaValues.some((entry) => !Number.isFinite(entry.value) || entry.value <= 0))) {
    errors.push("Yield rows must contain finite positive kg/ha values only.");
  }
  for (const row of RAINFALL) {
    const calculated =
      ((row.referenceYearRainfallMm - row.averageRainfallMm) / row.averageRainfallMm) * 100;
    if (Math.abs(calculated - row.deviationPercent) > 0.02) {
      errors.push(`Rainfall deviation does not reconcile for ${row.taluka}.`);
    }
  }
  if (new Set(RAINFALL.map((row) => row.taluka)).size !== 8) {
    errors.push("Expected seven taluka rainfall rows plus one district-average row.");
  }
  return { valid: errors.length === 0, errors };
}
