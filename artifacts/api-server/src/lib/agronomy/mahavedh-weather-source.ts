/**
 * Maharashtra MAHAvedh / MahaRain Automatic Weather Station source registry.
 *
 * Metadata/provenance only: this module does not fetch AWS observations.
 * A public MahaRain rainfall summary is documented, but no authenticated,
 * station-level, machine-readable MAHAvedh API contract was verified for
 * SENSOTECH. Skymet advertises AWS-live and historical weather APIs through
 * a request flow; availability/terms for this project remain unconfirmed.
 *
 * Never use this registry as current farm weather, sensor telemetry, or
 * station-specific rainfall. Do not generate agronomic actions from it.
 */

export const MAHAVEDH_SOURCE_URLS = {
  mahaRainPortal: "https://www.maharain.maharashtra.gov.in/",
  publicRainfallPage: "https://www.maharain.maharashtra.gov.in/RFContent.php",
  publicRainfallTiming: "https://www.maharain.maharashtra.gov.in/RFBottom.php",
  governmentAuditTerms: "https://krishi.maharashtra.gov.in/Site/Upload/Images/%E0%A4%B8%E0%A4%82%E0%A4%A6%E0%A4%B0%E0%A5%8D%E0%A4%AD_%E0%A4%85%E0%A4%9F%E0%A5%80_TOR_%E0%A4%85%E0%A4%AA%E0%A5%87%E0%A4%95%E0%A5%8D%E0%A4%B7%E0%A4%BF%E0%A4%A4_%E0%A4%95%E0%A4%BE%E0%A4%AE_%E0%A4%86%E0%A4%A3%E0%A4%BF_%E0%A4%85%E0%A4%9F%E0%A5%80_%E0%A4%B5_%E0%A4%B6%E0%A4%B0%E0%A5%8D%E0%A4%A4%E0%A5%80.pdf",
  skymetApiRequest: "https://www.skymetweather.com/corporate/skymet-APIs.html",
  pocraAmravatiSrep: "https://mahapocra.gov.in/docs/Amravati_srep.pdf",
  qualityIncidentReference: "https://timesofindia.indiatimes.com/city/aurangabad/jalna-officials-detect-data-tampering-at-40-automatic-weather-stations/articleshow/132565313.cms",
} as const;

export function buildMahavedhWeatherSourceReference() {
  return {
    registered: true,
    dataIngested: false,
    stationLevelFeedVerified: false,
    apiContractVerified: false,
    farmSpecificWeatherAvailable: false,
    recommendationReady: false,
    agency: "Government of Maharashtra, Department of Agriculture",
    implementationPartner: "Skymet Weather Services Pvt. Ltd. (Build-Own-Operate model, as stated in the Government ToR)",
    portalUrl: MAHAVEDH_SOURCE_URLS.mahaRainPortal,
    publicRainfallPageUrl: MAHAVEDH_SOURCE_URLS.publicRainfallPage,
    publicRainfallTimingUrl: MAHAVEDH_SOURCE_URLS.publicRainfallTiming,
    governmentAuditTermsUrl: MAHAVEDH_SOURCE_URLS.governmentAuditTerms,
    skymetApiRequestUrl: MAHAVEDH_SOURCE_URLS.skymetApiRequest,
    pocraInstitutionalReferenceUrl: MAHAVEDH_SOURCE_URLS.pocraAmravatiSrep,
    documentedParameters: [
      { id: "air-temperature", label: "Air temperature", unit: "°C" },
      { id: "relative-humidity", label: "Relative humidity", unit: "%" },
      { id: "wind-speed", label: "Wind speed", unit: "as supplied by source" },
      { id: "wind-direction", label: "Wind direction", unit: "direction" },
      { id: "rainfall", label: "Rainfall", unit: "mm" },
    ],
    documentedSamplingIntervalMinutes: 10,
    publicRainfallSummary: {
      available: true,
      aggregationWindow: "08:30 IST (previous day) to 08:20 IST (current day)",
      correctionWindowDays: 3,
      stationLevelRecordsExposedToSENSOTECH: false,
      notice: "The official MahaRain page says collection/connectivity delays can occur and rainfall records may be corrected within 3 days. The public page is a rainfall summary, not a verified station-level API feed.",
    },
    stationCountEvidence: [
      {
        count: 2127,
        sourceLabel: "Government of Maharashtra MAHAvedh AWS audit Terms of Reference",
        sourceUrl: MAHAVEDH_SOURCE_URLS.governmentAuditTerms,
        scope: "Statewide revenue-circle network stated in the audit ToR",
      },
      {
        count: 2335,
        sourceLabel: "Alternate MahaRain test-path landing page",
        sourceUrl: "https://www.maharain.maharashtra.gov.in/test/maharain/",
        scope: "Count displayed on an alternate /test/ portal path; production status and publication date not established",
      },
    ],
    stationCountDiscrepancy: {
      unresolved: true,
      notice: "The Government audit ToR states 2,127 AWS, while an alternate MahaRain /test/ page displays 2,335. The discrepancy has not been resolved; neither figure is promoted as a current operational count.",
    },
    apiAccess: {
      skymetAdvertisesAwsLiveAndHistoricalWeatherApis: true,
      publicUnauthenticatedStationApiVerified: false,
      credentialsOrCommercialTermsVerified: false,
      status: "request-access-required-or-unverified",
      notice: "Skymet publicly lists AWS Live Weather and Historical Weather APIs with a request flow. SENSOTECH has not received credentials, a schema, usage terms, or an approved data-sharing arrangement.",
    },
    institutionalIntegration: {
      pocraReportMentionsMahavedhHistoricalWeatherIntegratedThroughApis: true,
      sourceUrl: MAHAVEDH_SOURCE_URLS.pocraAmravatiSrep,
      notice: "A PoCRA Amravati SREP describes combining IMD forecast data with historical MAHAvedh weather through APIs. This documents institutional use, not a publicly accessible endpoint or authorization for SENSOTECH.",
    },
    qualityControls: {
      rainfallMayBeRevisedWithinDays: 3,
      independentStationQualityValidationRequired: true,
      reported2026JalnaTamperingInvestigationUrl: MAHAVEDH_SOURCE_URLS.qualityIncidentReference,
      notice: "A July 2026 news report describes a Jalna investigation into alleged AWS tampering. Treat station data as provisional until source QA, station health and anomaly checks are available; do not use raw readings for compensation/insurance conclusions.",
    },
    notice:
      "MAHAvedh is a Maharashtra Government AWS network operated under a BOO model. Government ToR documents temperature, humidity, wind and rainfall observations at 10-minute intervals. SENSOTECH has only registered source metadata: no MAHAvedh station observations have been ingested, no station-level public API contract or credentials have been verified, and no farm-specific weather reading is available from this registry. MahaRain's public rainfall summary may be corrected within 3 days. A station-count discrepancy (2,127 vs 2,335) remains unresolved. Do not present this registry as live weather, sensor telemetry, or use it to issue crop, spray, irrigation, fertilizer, insurance or compensation recommendations.",
  };
}
