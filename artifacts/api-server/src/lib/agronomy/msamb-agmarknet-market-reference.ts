/**
 * Maharashtra mandi-price source registry for the future SENSOTECH Economics
 * & Market module.
 *
 * This is source/provenance metadata only. It does not fetch, parse, cache or
 * forecast live prices. Public report pages are readable, but a supported,
 * authorized machine-to-machine MSAMB feed was not verified. The OGD portal
 * lists AGMARKNET daily price resources and a catalog API; project credentials
 * and an exact authorized resource API contract have not been established.
 *
 * Never conflate MSAMB's reported average price with AGMARKNET's modal price.
 * Never treat one day's wholesale market rate as a guaranteed farm-gate price,
 * net realization, MSP, price forecast or crop-profit estimate.
 */

export const MAHARASHTRA_MARKET_PRICE_SOURCE_URLS = {
  msambDailyReport: "https://www.msamb.com/Sakal.aspx",
  msambArrivalPriceInformation: "https://www.msamb.com/ApmcDetail/APMCPriceInformation",
  msambMarketPriceDataEntryGuide: "https://data.msamb.com/info.aspx",
  msambAnnualReport2023_24: "https://www.msamb.com/Documents/AR_2023_24_English.pdf",
  agmarknet: "https://agmarknet.gov.in/",
  ogdMandiPriceCatalogue: "https://data.gov.in/catalog/current-daily-price-various-commodities-various-markets-mandi",
  ogdVarietyWiseDailyPrices: "https://data.gov.in/resource/variety-wise-daily-market-prices-data-commodity",
  ogdCurrentDailyPriceResource: "https://data.gov.in/resource/current-daily-price-various-commodities-various-markets-mandi",
  ogdCatalogApiDirectory: "https://www.data.gov.in/apis/6141ea17-a69d-4713-b600-0a43c8fd9a6c",
  enamLivePriceDashboard: "https://www.enam.gov.in/web/dashboard/live_price",
  enamTradeDetails: "https://www.enam.gov.in/web/trading-details",
  marketIntelligenceCellMethodology:
    "https://smart-ms-grievanceapi.smart-mh.org/CMSAttachments/Technical%20Note%20on%20Methodology%20for%20Price%20Analysis%20and%20Forecasting_165824115839.pdf",
} as const;

export const MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS = {
  msamb: [
    "reportDate",
    "commodity",
    "apmcMarket",
    "varietyOrGrade",
    "reportedUnit",
    "arrivals",
    "minimumPrice",
    "maximumPrice",
    "averagePrice",
  ],
  agmarknet: [
    "state",
    "district",
    "market",
    "commodity",
    "variety",
    "arrivalDate",
    "minimumPrice",
    "maximumPrice",
    "modalPrice",
  ],
  enam: [
    "state",
    "apmc",
    "commodity",
    "tradeDate",
    "unit",
    "arrivals",
    "quantityTraded",
    "minimumPrice",
    "maximumPrice",
    "modalPrice",
  ],
} as const;

export function buildMaharashtraMarketPriceSourceReference() {
  return {
    registered: true,
    dataIngested: false,
    liveApiVerified: false,
    apiCredentialsOrDataSharingTermsVerified: false,
    recommendationReady: false,
    agency: "Maharashtra State Agricultural Marketing Board (MSAMB), Pune",
    nationalPriceSourceAgency:
      "Directorate of Marketing and Inspection (DMI), Ministry of Agriculture and Farmers Welfare",
    msambDailyReportUrl: MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambDailyReport,
    msambArrivalPriceInformationUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambArrivalPriceInformation,
    msambMarketPriceDataEntryGuideUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambMarketPriceDataEntryGuide,
    msambAnnualReportUrl: MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambAnnualReport2023_24,
    agmarknetUrl: MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.agmarknet,
    ogdMandiPriceCatalogueUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.ogdMandiPriceCatalogue,
    ogdVarietyWiseDailyPricesUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.ogdVarietyWiseDailyPrices,
    ogdCurrentDailyPriceResourceUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.ogdCurrentDailyPriceResource,
    ogdCatalogApiDirectoryUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.ogdCatalogApiDirectory,
    enamLivePriceDashboardUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.enamLivePriceDashboard,
    enamTradeDetailsUrl: MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.enamTradeDetails,
    marketIntelligenceCellMethodologyUrl:
      MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.marketIntelligenceCellMethodology,
    msamb: {
      reportFrequency: "Daily, as APMCs upload arrivals and prices",
      sourceRecordFields: [...MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.msamb],
      priceStatistic: "averagePrice",
      sourceUploadModel: "APMCs upload daily arrivals and market prices directly to MSAMB",
      publicReportReadTested: true,
      reportSnapshotObservedAt: "2026-12-20",
      reportDateObserved: "2026-12-19",
      reportSnapshotUrl: MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambDailyReport,
      note:
        "MSAMB asks users to contact the relevant APMC for additional information before taking a sale decision. A missing row must not be interpreted as zero arrivals or zero price.",
      historicalBulkApiVerified: false,
      machineReadableFeedVerified: false,
    },
    agmarknet: {
      sourceRecordFields: [...MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.agmarknet],
      priceStatistic: "modalPrice",
      granularity: "Daily",
      ogdCatalogLastUpdatedObserved: "2026-12-20",
      varietyWiseResourceLastUpdatedObserved: "2026-12-02",
      currentDailyResourceLastUpdatedObserved: "2026-12-06",
      catalogApiListed: true,
      exactAuthorizedResourceEndpointVerified: false,
      projectApiCredentialsVerified: false,
      note:
        "OGD/AGMARKNET publishes daily wholesale minimum, maximum and modal prices. OGD resource metadata lists state, district, market, commodity and variety fields. This registry does not include a data.gov.in API key or fetch any rows.",
    },
    enam: {
      sourceRecordFields: [...MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.enam],
      tradeDetailsPagePublic: true,
      priceStatistic: "minModalMax",
      nationalCoverageOnly: true,
      maharashtraMandiCoverageVerifiedForEveryApmc: false,
      note:
        "e-NAM provides public dashboard/trade-detail pages for participating mandis only. Do not assume e-NAM coverage equals every Maharashtra APMC.",
    },
    statisticSemantics: {
      msambAveragePriceIsNotAgmarknetModalPrice: true,
      preserveSourceStatisticName: true,
      preserveSourceUnitAndVariety: true,
      neverConvertMissingPricesToZero: true,
      note:
        "MSAMB uses 'सर्वसाधारण दर' (average/general price); AGMARKNET uses modal price (the price at which the maximum quantity is sold). Store and display them as distinct statistics.",
    },
    qualityAndDecisionSafeguards: {
      sourceUploadsCanBeDelayedOrIncomplete: true,
      verifyReportDateAndRetrievalTime: true,
      neverConvertMissingPricesToZero: true,
      contactApmcBeforeSaleDecision: true,
      spotWholesalePriceNotFarmGateNetRealization: true,
      excludeTransportCommissionHandlingAndQualityDeductionsUnlessKnown: true,
      oneDayPriceIsNotForecast: true,
      oneDayPriceIsNotMspOrGuaranteedSalePrice: true,
      noProfitEstimateWithoutValidatedCostsAndYield: true,
      notice:
        "APMC market prices are spot wholesale observations and may be missing, delayed, market/variety/grade-specific or revised. They are not a guaranteed farmer realization, MSP, farm-gate bid, price forecast or net profit. Keep the source statistic (average vs modal), date, unit, variety/grade, market and arrivals attached. Do not compare unlike grades/units or estimate crop profitability without validated yield, grade, transport, handling, commission, storage and other cost assumptions. Confirm current rates with the relevant APMC before selling.",
    },
    notice:
      "Maharashtra market-price source registry only. MSAMB publishes daily APMC arrivals and average prices; AGMARKNET/OGD publishes daily min/max/modal price resources; e-NAM exposes price/trade dashboards for participating markets. SENSOTECH has not ingested any market-price rows and has not verified an authorized machine-readable feed, API key, data-sharing terms or complete APMC coverage. This metadata must not be used to invent today's price, issue price forecasts, promise a sale rate, choose crops, or calculate expected net farm income.",
  };
}
