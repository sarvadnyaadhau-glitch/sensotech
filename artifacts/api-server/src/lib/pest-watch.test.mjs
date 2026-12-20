import assert from "node:assert/strict";
import test from "node:test";
import { buildTenDayPestWatchReadiness } from "./pest-watch.ts";

test("never emits a pest probability when no validated crop-pest model is registered", () => {
  const result = buildTenDayPestWatchReadiness({
    crop: "Cotton",
    cropStage: "flowering",
    availableForecastDays: 10,
    recentCropsapRecords: 2,
    hasFarmerScoutingNotes: true,
    hasSavedSatelliteContext: true,
  });

  assert.equal(result.horizonDays, 10);
  assert.equal(result.forecastDaysAvailable, 10);
  assert.equal(result.canIssuePestForecast, false);
  assert.equal(result.forecastStatus, "not-issued");
  assert.equal(result.modelStatus, "not-registered");
  assert.equal(result.pestRisk, null);
  assert.equal(result.probability, null);
  assert.ok(result.missingEvidence.includes("locally-validated-crop-pest-model"));
  assert.ok(result.missingEvidence.includes("verified-field-trap-or-scouting-observations"));
});

test("marks missing crop context and incomplete weather horizon", () => {
  const result = buildTenDayPestWatchReadiness({
    crop: "not confirmed",
    cropStage: "not sure",
    availableForecastDays: 7,
    recentCropsapRecords: 0,
    hasFarmerScoutingNotes: false,
    hasSavedSatelliteContext: false,
  });

  assert.equal(result.cropKnown, false);
  assert.equal(result.cropStageKnown, false);
  assert.equal(result.forecastDaysAvailable, 7);
  assert.ok(result.missingEvidence.includes("crop"));
  assert.ok(result.missingEvidence.includes("crop-stage"));
  assert.ok(result.missingEvidence.includes("complete-10-day-weather-window"));
  assert.equal(result.pestRisk, null);
});
