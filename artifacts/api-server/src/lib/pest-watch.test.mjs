import assert from "node:assert/strict";
import test from "node:test";
import { buildTenDayPestWatchReadiness, selectFuturePestWatchDays, buildPestForecastResearchCandidates } from "./pest-watch.ts";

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

test("counts tomorrow through day ten in India, excluding today and duplicate dates", () => {
  const now = new Date("2026-12-22T20:00:00Z"); // Dec 23 IST
  const daily = Array.from({ length: 11 }, (_, i) => ({ date: new Date(Date.UTC(2026, 11, 23 + i)).toISOString().slice(0, 10) }));
  const full = selectFuturePestWatchDays(daily, now);
  assert.equal(full.days.length, 10);
  assert.equal(full.expectedDates[0], "2026-12-24");
  assert.equal(full.expectedDates[9], "2027-01-02");
  const gap = selectFuturePestWatchDays([...daily.slice(0, -1), daily[1]], now);
  assert.equal(gap.days.length, 8);
  assert.deepEqual(gap.missingDates, ["2026-12-24", "2027-01-02"]);
});
test("shows only research candidates matching cotton and Maharashtra district scope", () => {
  const futureDays = Array.from({ length: 10 }, () => ({
    temperatureMaxC: 31, temperatureMinC: 19, precipitationMm: 0,
    relativeHumidityMaxPercent: 80, relativeHumidityMinPercent: 40,
  }));
  const candidates = buildPestForecastResearchCandidates({ crop: "Cotton", district: "Akola", futureDays });
  assert.equal(candidates.length, 3);
  assert.equal(candidates[1].id, "icar-cicr-pbw-thermal-2021");
  assert.equal(candidates[1].status, "research-only");
  assert.equal(candidates[0].status, "research-only");
  assert.deepEqual(candidates[0].rawWeatherAvailable, ["Max_T", "Min_T", "RF"]);
  assert.equal(candidates[0].modelInputsUnverified.length, 8);
  assert.ok(candidates[0].modelInputsUnverified.includes("SMI"));
  assert.ok(candidates[0].modelInputsUnverified.includes("RH"));
  assert.equal(buildPestForecastResearchCandidates({ crop: "Soybean", district: "Akola", futureDays }).length, 4);
  assert.equal(buildPestForecastResearchCandidates({ crop: "Cotton", district: null, futureDays }).length, 0);
  assert.equal(buildPestForecastResearchCandidates({ crop: "Cotton", district: "Nanded", futureDays }).length, 2);
  assert.deepEqual(buildPestForecastResearchCandidates({ crop: "Cotton", district: "Akola", futureDays: futureDays.slice(0, 9) })[0].rawWeatherAvailable, []);
});

test("selects explicit crop aliases and never treats research references as forecasts", () => {
  for (const [crop, expected] of [["सोयाबीन", 4], ["तूर", 3], ["हरभरा", 3], ["Tur", 3], ["Chana", 3]]) {
    const models = buildPestForecastResearchCandidates({ crop, district: "Akola", futureDays: [] });
    assert.equal(models.length, expected);
    assert.ok(models.every(m => m.status === "research-only" && m.modelInputsUnverified.length > 0));
    assert.ok(models.every(m => m.rawWeatherAvailable.length === 0));
  }
  assert.equal(buildPestForecastResearchCandidates({ crop: "Wheat", district: "Akola", futureDays: [] }).length, 0);
  assert.equal(buildPestForecastResearchCandidates({ crop: "Soybean", district: null, futureDays: [] }).length, 0);
  const tur = buildPestForecastResearchCandidates({ crop: "Tur", district: "Akola", futureDays: [] });
  assert.ok(tur.some(m => m.pests.some(p => p.includes("viral"))));
  assert.ok(tur.some(m => m.pests.some(p => p.includes("oomycete"))));
});
