import assert from "node:assert/strict";
import test from "node:test";
import { pinkBollwormDegreeDays, estimatePinkBollwormThermalWindow } from "./pink-bollworm-phenology.ts";

test("single-sine model handles below, inside and above thresholds", () => {
  assert.equal(pinkBollwormDegreeDays(5, 12), 0);
  assert.equal(pinkBollwormDegreeDays(20, 30), 12);
  assert.equal(pinkBollwormDegreeDays(35, 40), 21);
  assert.equal(pinkBollwormDegreeDays(23, 23), 10);
  assert.throws(() => pinkBollwormDegreeDays(30, 20), /INVALID_DAILY_TEMPERATURE/);
  assert.throws(() => pinkBollwormDegreeDays(NaN, 30), /INVALID_DAILY_TEMPERATURE/);
});
test("analytic sine integration matches independent numerical integration", () => {
  for (const [min, max] of [[8, 28], [22, 40], [8, 45], [13, 34]]) {
    let sum = 0;
    const n = 100000;
    for (let i = 0; i < n; i++) {
      const temperature = (min + max) / 2 + (max - min) / 2 * Math.sin(2 * Math.PI * (i + 0.5) / n);
      sum += Math.max(0, Math.min(34, temperature) - 13);
    }
    assert.ok(Math.abs(pinkBollwormDegreeDays(min, max) - sum / n) < 1e-6);
  }
});
const day = (n) => ({ date: new Date(Date.UTC(2026, 8, 1 + n)).toISOString().slice(0, 10), minC: 23, maxC: 23 });
const fixture = () => ({
  peak: { date: day(0).date, confirmedOn: day(3).date, evidenceId: "synthetic-test-only", verified: true },
  asOfDate: day(41).date,
  observed: Array.from({ length: 41 }, (_, i) => day(i + 1)),
  forecast: Array.from({ length: 10 }, (_, i) => day(i + 42)),
});
test("synthetic 410 DD baseline yields band milestones on days 8, 9 and 10 without a pest alert", () => {
  const result = estimatePinkBollwormThermalWindow(fixture());
  assert.equal(result.status, "research-estimate");
  assert.equal(result.accumulatedDegreeDays, 410);
  assert.deepEqual(result.milestones, { lowerDate: day(49).date, midpointDate: day(50).date, upperDate: day(51).date });
  assert.equal(result.canIssuePestAlert, false);
  assert.equal(result.pestRisk, null);
  assert.equal(result.probability, null);
});
test("requires a verified peak known by the cutoff and continuous nonduplicated weather", () => {
  const f = fixture();
  for (const input of [
    { ...f, peak: { ...f.peak, verified: false } },
    { ...f, peak: { ...f.peak, confirmedOn: day(42).date } },
    { ...f, observed: f.observed.slice(1) },
    { ...f, forecast: f.forecast.slice(1) },
    { ...f, forecast: [...f.forecast.slice(1), f.forecast[1]] },
    { ...f, forecast: [{ ...f.forecast[0], minC: NaN }, ...f.forecast.slice(1)] },
  ]) {
    const result = estimatePinkBollwormThermalWindow(input);
    assert.equal(result.status, "insufficient-evidence");
    assert.equal(result.canIssuePestAlert, false);
  }
});
test("does not extrapolate beyond ten days or issue a late warning after band entry", () => {
  const f = fixture();
  const cold = estimatePinkBollwormThermalWindow({ ...f, forecast: f.forecast.map(d => ({ ...d, maxC: 12, minC: 10 })) });
  assert.deepEqual(cold.milestones, { lowerDate: null, midpointDate: null, upperDate: null });
  const late = estimatePinkBollwormThermalWindow({ ...f, observed: f.observed.map(d => ({ ...d, minC: 26, maxC: 26 })) });
  assert.equal(late.reason, "THERMAL_BAND_ALREADY_REACHED");
});
