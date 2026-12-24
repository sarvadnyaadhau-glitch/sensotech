import assert from "node:assert/strict";
import test from "node:test";
import { compareSoybeanGirdleBeetleWeatherProfile, compareSoybeanRustWeatherConditions } from "./pulse-soybean-weather-research.ts";
const week = (smw, meanMaxC = 30, meanRH = 89, totalRainMm = 50) => ({ year: 2026, smw, meanMaxC, meanRH, totalRainMm });
const profile = () => ({ target: week(36), lag1: week(35), lag2: week(34), aggregationVerified: true, evidenceId: "synthetic" });
test("weekly profile compares all seven reported ranges with no predictive output", () => {
  const result = compareSoybeanGirdleBeetleWeatherProfile(profile());
  assert.equal(result.status, "research-comparison");
  assert.equal(result.comparisons.length, 7);
  assert.equal(result.matchesReportedProfile, true);
  assert.equal(result.pestRisk, null);
  assert.equal(result.canIssuePestAlert, false);
  assert.equal(compareSoybeanGirdleBeetleWeatherProfile({ ...profile(), target: week(36, 32) }).matchesReportedProfile, false);
});
test("rejects wrong season, missing data, mismatched lags and unverified averaging", () => {
  for (const args of [
    { ...profile(), target: week(10) },
    { ...profile(), lag1: week(34) },
    { ...profile(), lag2: week(34, 30, NaN) },
    { ...profile(), aggregationVerified: false },
  ]) assert.equal(compareSoybeanGirdleBeetleWeatherProfile(args).status, "insufficient-evidence");
});
const hour = (i, leafWet = true) => ({ startAt: new Date(Date.UTC(2026, 7, 20, i)).toISOString(), temperatureC: 25, relativeHumidityPercent: 85, leafWet });
const rust = (hours) => ({ hours, cropStage: "flowering", wetnessSource: "field-measured", evidenceId: "synthetic" });
test("rust compares only consecutive documented wet hours", () => {
  const result = compareSoybeanRustWeatherConditions(rust([hour(0), hour(1), hour(2), hour(3, false), hour(4), hour(5)]));
  assert.equal(result.status, "research-comparison");
  assert.deepEqual(result.matchingIntervals, [{ startAt: hour(0).startAt, endAt: hour(3).startAt, hours: 3 }]);
  assert.equal(result.probability, null);
  assert.equal(result.canIssuePestAlert, false);
});
test("missing wetness, gaps, duplicates and bad crop stage never imply a clear or infected field", () => {
  for (const args of [
    rust([hour(0), hour(1, null), hour(2)]),
    rust([hour(0), hour(2), hour(3)]),
    rust([hour(0), hour(1), hour(1)]),
    { ...rust([hour(0), hour(1), hour(2)]), wetnessSource: "unknown" },
    { ...rust([hour(0), hour(1), hour(2)]), cropStage: "unknown" },
  ]) assert.equal(compareSoybeanRustWeatherConditions(args).status, "insufficient-evidence");
  const dry = compareSoybeanRustWeatherConditions(rust([hour(0, false), hour(1, false), hour(2, false)]));
  assert.deepEqual(dry.matchingIntervals, []);
  assert.equal(dry.pestRisk, null);
});
