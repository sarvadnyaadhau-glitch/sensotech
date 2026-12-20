import assert from "node:assert/strict";
import test from "node:test";
import { buildFarmAiActionPlanSourceMetadata } from "./farm-ai-source-metadata.ts";

const base = {
  sensorFresh: true,
  weatherAvailable: true,
  satelliteAvailable: false,
  cameraScanAvailable: true,
  pdkvAdvisories: [],
  pdkv2026Recommendations: [],
  mpkv2026Recommendations: [],
  vnmkv2026VarietyReferences: [],
  dbskkvAgronomy2023Recommendations: [],
  pocraSoilContext: { available: false },
  cropsapContext: { available: false },
  ipmContext: { available: true },
  gkmsContext: { available: false, district: null },
  akolaDsaContext: { available: false, district: null },
  mahabeejContext: { available: false, districtOrState: null },
  hortsapContext: { available: false, crop: null, district: null, reportYear: 2025 },
  gsdaGroundwaterSource: { registered: true, ingested: false, liveTelemetryValidated: false },
  icarBhoomiSoilReference: { registered: true, dataIngested: false, recommendationReady: false },
  mahavedhWeatherSource: { registered: true, dataIngested: false, stationLevelFeedVerified: false, recommendationReady: false },
  marketPriceSources: { registered: true, dataIngested: false, recommendationReady: false },
};

test("includes VNMKV variety references in action-plan source metadata", () => {
  const reference = {
    id: "vnmkv-soybean-variety",
    title: "Official VNMKV variety-release reference",
  };
  const sources = buildFarmAiActionPlanSourceMetadata({
    ...base,
    vnmkv2026VarietyReferences: [reference],
  });

  assert.deepEqual(sources.vnmkv2026VarietyReferences, [reference]);
  const dbskkv = { id: "dbskkv-2023-rice-ratnagiri", district: "Ratnagiri" };
  const dbskkvSources = buildFarmAiActionPlanSourceMetadata({ ...base, dbskkvAgronomy2023Recommendations: [dbskkv] });
  assert.deepEqual(dbskkvSources.dbskkvAgronomy2023Recommendations, [dbskkv]);
  assert.deepEqual(sources.pdkvAdvisories, []);
  assert.deepEqual(sources.mpkv2026Recommendations, []);
});

test("keeps VNMKV provenance explicit when the action plan uses safe fallback", () => {
  const sources = buildFarmAiActionPlanSourceMetadata({
    ...base,
    sensorFresh: false,
    weatherAvailable: false,
    cameraScanAvailable: false,
    vnmkv2026VarietyReferences: [],
    fallback: true,
  });

  assert.deepEqual(sources.vnmkv2026VarietyReferences, []);
  assert.deepEqual(sources.dbskkvAgronomy2023Recommendations, []);
  assert.equal(sources.fallback, true);
});

test("includes IMD GKMS district bulletin provenance in action-plan source metadata", () => {
  const gkms = {
    available: true,
    district: "Akola",
    sourceUrl: "https://imdagrimet.gov.in/Services/DistrictBulletin.php?district=Akola&language=English&state=Maharashtra",
    retrievedAt: "2026-12-19T08:00:00.000Z",
    documentType: "application/pdf",
    sizeBytes: 2048,
    notice: "Check printed issue and validity dates.",
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, gkmsContext: gkms });
  assert.deepEqual(sources.gkmsContext, gkms);
});


test("includes Akola DES annual baseline provenance in action-plan source metadata", () => {
  const dsa = {
    available: true,
    district: "Akola",
    publicationYear: 2026,
    referenceYear: "2025-26",
    issueDate: "2026-12-15",
    sourceUrl: "https://mahaces.maharashtra.gov.in/files/publication/dsa/2025-26/DSA_Akola_2025-26.pdf",
    sourceTables: [{ table: "5.9", coverage: "Rainfall", printedPage: "128" }],
    notIngestedTables: [{ table: "5.4", subject: "Chemical-fertilizer distribution" }],
    provisional: true,
    notice: "Annual district baseline only.",
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, akolaDsaContext: dsa });
  assert.deepEqual(sources.akolaDsaContext, dsa);
  const mahabeej = { available: true, districtOrState: "Maharashtra", catalogueUpdatedAt: "2025-09-15", references: [{ id: "mahabeej-moong-utkarsha" }] };
  const withMahabeej = buildFarmAiActionPlanSourceMetadata({ ...base, mahabeejContext: mahabeej });
  assert.deepEqual(withMahabeej.mahabeejContext, mahabeej);
});

test("includes HORTSAP 2025 historical surveillance provenance in action-plan source metadata", () => {
  const hortsap = {
    available: true,
    reportYear: 2025,
    crop: "Banana",
    district: "Akola",
    annualReportUrl: "https://nriipm.res.in/NCIPMPDFs/AnnualReport/AnnualReportH-2025.pdf",
    currentPortalUrl: "https://nriipm.res.in/Horticulture/Default.aspx",
    cropCoverage: { crop: "Banana", areaHa: 104947, districts: 11, talukas: 27, villages: 458, pestScoutEntries: 101898, pestMonitorEntries: 2928, advisoriesIssued: 0 },
    matchedObservations: [{ id: "hortsap-2025-banana-leaf-spot-akola", crop: "Banana", pest: "Leaf spot", district: "Akola", etCrossedVillages: 12, reportingWindow: "27th Standard Meteorological Week" }],
    notice: "Historical 2025 reference only.",
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, hortsapContext: hortsap });
  assert.deepEqual(sources.hortsapContext, hortsap);
});

test("includes GSDA groundwater registry provenance without claiming data ingestion", () => {
  const gsda = {
    registered: true,
    ingested: false,
    liveTelemetryValidated: false,
    manualMonthlyDataset: { period: "1970-2025", ingestionStatus: "metadata-verified-csv-not-ingested" },
    telemetry: { status: "excluded-pending-source-attribution" },
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, gsdaGroundwaterSource: gsda });
  assert.deepEqual(sources.gsdaGroundwaterSource, gsda);
});


test("includes ICAR-NBSS&LUP BHOOMI map provenance without claiming farm-specific data", () => {
  const bhoomi = {
    registered: true,
    dataIngested: false,
    directApiVerified: false,
    farmSpecificValuesAvailable: false,
    recommendationReady: false,
    fertilityLayers: [{ id: "soil-ph-2025", year: 2025 }],
    catalogueGaps: { layerSpecificMaharashtraCoverageUnverified: true },
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, icarBhoomiSoilReference: bhoomi });
  assert.deepEqual(sources.icarBhoomiSoilReference, bhoomi);
});


test("includes MAHAvedh weather provenance without claiming live observations", () => {
  const mahavedh = {
    registered: true,
    dataIngested: false,
    stationLevelFeedVerified: false,
    apiContractVerified: false,
    farmSpecificWeatherAvailable: false,
    recommendationReady: false,
    stationCountDiscrepancy: { unresolved: true },
    publicRainfallSummary: { available: true, correctionWindowDays: 3 },
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, mahavedhWeatherSource: mahavedh });
  assert.deepEqual(sources.mahavedhWeatherSource, mahavedh);
});


test("includes MSAMB and AGMARKNET source provenance without claiming price ingestion", () => {
  const market = {
    registered: true,
    dataIngested: false,
    liveApiVerified: false,
    apiCredentialsOrDataSharingTermsVerified: false,
    recommendationReady: false,
    msamb: { priceStatistic: "averagePrice", machineReadableFeedVerified: false },
    agmarknet: { priceStatistic: "modalPrice", projectApiCredentialsVerified: false },
    statisticSemantics: { msambAveragePriceIsNotAgmarknetModalPrice: true },
  };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, marketPriceSources: market });
  assert.deepEqual(sources.marketPriceSources, market);
});


test("exposes the exact weather provider and retrieval timestamp used by the plan", () => {
  const weatherSource = { provider: "MET Norway", fetchedAt: "2026-12-20T11:30:00.000Z", location: "Akola" };
  const sources = buildFarmAiActionPlanSourceMetadata({ ...base, weatherSource });
  assert.deepEqual(sources.weatherSource, weatherSource);
});
