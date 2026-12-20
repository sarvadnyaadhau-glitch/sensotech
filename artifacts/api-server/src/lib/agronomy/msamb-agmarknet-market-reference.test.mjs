import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMaharashtraMarketPriceSourceReference,
  MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS,
  MAHARASHTRA_MARKET_PRICE_SOURCE_URLS,
} from "./msamb-agmarknet-market-reference.ts";

test("registers Maharashtra MSAMB, AGMARKNET and e-NAM sources without claiming ingestion", () => {
  const source = buildMaharashtraMarketPriceSourceReference();
  assert.equal(source.registered, true);
  assert.equal(source.dataIngested, false);
  assert.equal(source.liveApiVerified, false);
  assert.equal(source.apiCredentialsOrDataSharingTermsVerified, false);
  assert.equal(source.recommendationReady, false);
  assert.equal(source.msamb.publicReportReadTested, true);
  assert.equal(source.msamb.machineReadableFeedVerified, false);
  assert.equal(source.agmarknet.catalogApiListed, true);
  assert.equal(source.agmarknet.projectApiCredentialsVerified, false);
  assert.equal(source.enam.tradeDetailsPagePublic, true);
  assert.equal(source.enam.maharashtraMandiCoverageVerifiedForEveryApmc, false);
});

test("keeps MSAMB average price separate from AGMARKNET modal price", () => {
  const source = buildMaharashtraMarketPriceSourceReference();
  assert.equal(source.msamb.priceStatistic, "averagePrice");
  assert.equal(source.agmarknet.priceStatistic, "modalPrice");
  assert.equal(source.statisticSemantics.msambAveragePriceIsNotAgmarknetModalPrice, true);
  assert.equal(source.statisticSemantics.preserveSourceStatisticName, true);
  assert.ok(MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.msamb.includes("averagePrice"));
  assert.ok(MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.agmarknet.includes("modalPrice"));
});

test("requires source date, unit, variety and arrivals to remain attached to prices", () => {
  const source = buildMaharashtraMarketPriceSourceReference();
  for (const field of ["reportDate", "varietyOrGrade", "reportedUnit", "arrivals"]) {
    assert.ok(MAHARASHTRA_MARKET_PRICE_SOURCE_FIELDS.msamb.includes(field));
  }
  assert.equal(source.qualityAndDecisionSafeguards.verifyReportDateAndRetrievalTime, true);
  assert.equal(source.qualityAndDecisionSafeguards.neverConvertMissingPricesToZero, true);
});

test("blocks farm-gate, forecast, MSP and profit claims from spot wholesale data", () => {
  const source = buildMaharashtraMarketPriceSourceReference();
  assert.equal(source.qualityAndDecisionSafeguards.spotWholesalePriceNotFarmGateNetRealization, true);
  assert.equal(source.qualityAndDecisionSafeguards.oneDayPriceIsNotForecast, true);
  assert.equal(source.qualityAndDecisionSafeguards.oneDayPriceIsNotMspOrGuaranteedSalePrice, true);
  assert.equal(source.qualityAndDecisionSafeguards.noProfitEstimateWithoutValidatedCostsAndYield, true);
  assert.match(source.notice, /has not ingested any market-price rows/i);
});

test("uses only official MSAMB, OGD, AGMARKNET and e-NAM source links", () => {
  assert.equal(MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.msambDailyReport, "https://www.msamb.com/Sakal.aspx");
  assert.match(MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.ogdMandiPriceCatalogue, /data.gov.in\/catalog/);
  assert.match(MAHARASHTRA_MARKET_PRICE_SOURCE_URLS.enamLivePriceDashboard, /enam\.gov\.in/);
});
