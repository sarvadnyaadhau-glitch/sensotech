import assert from "node:assert/strict";
import test from "node:test";
import { buildMahavedhWeatherSourceReference, MAHAVEDH_SOURCE_URLS } from "./mahavedh-weather-source.ts";

test("registers official MAHAvedh provenance without claiming a live station feed", () => {
  const source = buildMahavedhWeatherSourceReference();
  assert.equal(source.registered, true);
  assert.equal(source.dataIngested, false);
  assert.equal(source.stationLevelFeedVerified, false);
  assert.equal(source.apiContractVerified, false);
  assert.equal(source.farmSpecificWeatherAvailable, false);
  assert.equal(source.recommendationReady, false);
  assert.equal(source.documentedSamplingIntervalMinutes, 10);
  assert.deepEqual(source.documentedParameters.map((item) => item.id), [
    "air-temperature", "relative-humidity", "wind-speed", "wind-direction", "rainfall",
  ]);
});

test("keeps rainfall revision delay and station-count discrepancy explicit", () => {
  const source = buildMahavedhWeatherSourceReference();
  assert.equal(source.publicRainfallSummary.available, true);
  assert.equal(source.publicRainfallSummary.correctionWindowDays, 3);
  assert.equal(source.publicRainfallSummary.stationLevelRecordsExposedToSENSOTECH, false);
  assert.equal(source.stationCountDiscrepancy.unresolved, true);
  assert.deepEqual(source.stationCountEvidence.map((item) => item.count), [2127, 2335]);
});

test("does not turn institutional or commercial API references into SENSOTECH access", () => {
  const source = buildMahavedhWeatherSourceReference();
  assert.equal(source.apiAccess.skymetAdvertisesAwsLiveAndHistoricalWeatherApis, true);
  assert.equal(source.apiAccess.publicUnauthenticatedStationApiVerified, false);
  assert.equal(source.apiAccess.credentialsOrCommercialTermsVerified, false);
  assert.equal(source.institutionalIntegration.pocraReportMentionsMahavedhHistoricalWeatherIntegratedThroughApis, true);
  assert.equal(source.dataIngested, false);
  assert.ok(MAHAVEDH_SOURCE_URLS.governmentAuditTerms.includes("krishi.maharashtra.gov.in"));
});

test("carries explicit station quality caveats and blocks insurance-grade claims", () => {
  const source = buildMahavedhWeatherSourceReference();
  assert.equal(source.qualityControls.independentStationQualityValidationRequired, true);
  assert.match(source.qualityControls.notice, /provisional/i);
  assert.match(source.notice, /Do not present this registry as live weather/i);
});
