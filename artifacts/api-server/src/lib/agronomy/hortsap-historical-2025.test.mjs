import assert from "node:assert/strict";
import test from "node:test";
import {
  buildHortsapHistoricalContext,
  HORTSAP_ANNUAL_REPORT_2025_URL,
  HORTSAP_CROP_COVERAGE,
  HORTSAP_HISTORICAL_OBSERVATIONS,
  validateHortsapHistoricalData,
} from "./hortsap-historical-2025.ts";

test("matches the 2025 banana leaf-spot ETL summary for Akola without calling it current", () => {
  const result = buildHortsapHistoricalContext({ crop: "Banana", location: "Akola, Maharashtra" });
  assert.equal(result.source.available, true);
  assert.equal(result.source.reportYear, 2025);
  assert.equal(result.source.matchedObservations.length, 1);
  assert.equal(result.source.matchedObservations[0].pest, "Leaf spot");
  assert.equal(result.source.matchedObservations[0].etCrossedVillages, 12);
  assert.match(result.source.matchedObservations[0].reportingWindow ?? "", /27th/);
  assert.match(result.promptContext, /not today's outbreak status/i);
});

test("matches pomegranate bacterial-blight observation for Nashik only", () => {
  const result = buildHortsapHistoricalContext({ crop: "Pomegranate", location: "Nashik, Maharashtra" });
  assert.equal(result.source.matchedObservations.length, 1);
  assert.equal(result.source.matchedObservations[0].pest, "Bacterial blight");
  assert.equal(result.source.matchedObservations[0].etCrossedVillages, 3);
});

test("matches historical tomato fruit-borer count for Pune", () => {
  const result = buildHortsapHistoricalContext({ crop: "Tomato", location: "Pune, Maharashtra" });
  const observation = result.source.matchedObservations.find((item) => item.pest === "Fruit borer");
  assert.equal(observation?.etCrossedVillages, 44);
});

test("does not guess between Nagpur mandarin and sweet orange when crop is only called orange", () => {
  const result = buildHortsapHistoricalContext({ crop: "orange", location: "Nagpur, Maharashtra" });
  assert.equal(result.source.available, false);
  assert.equal(result.source.cropCoverage, null);
  assert.deepEqual(result.source.matchedObservations, []);
});

test("does not convert regional history into a Nanded farm alert when no local row exists", () => {
  const result = buildHortsapHistoricalContext({ crop: "Banana", location: "Nanded, Maharashtra" });
  assert.equal(result.source.available, true);
  assert.equal(result.source.district, "Nanded");
  assert.deepEqual(result.source.matchedObservations, []);
  assert.match(result.promptContext, /not evidence that the pest was absent/i);
});

test("crop coverage can be returned without inventing a pest hotspot", () => {
  const result = buildHortsapHistoricalContext({ crop: "Mango", location: "Maharashtra" });
  assert.equal(result.source.available, true);
  assert.equal(result.source.cropCoverage?.districts, 11);
  assert.deepEqual(result.source.matchedObservations, []);
});

test("recognises historical district aliases without altering the report's canonical district label", () => {
  const result = buildHortsapHistoricalContext({ crop: "Tomato", location: "Aurangabad, Maharashtra" });
  assert.equal(result.source.district, "Sambhajinagar");
  assert.equal(result.source.matchedObservations[0]?.district, "Sambhajinagar");
});

test("limits non-Maharashtra farms from receiving this Maharashtra HORTSAP reference", () => {
  const result = buildHortsapHistoricalContext({ crop: "Banana", location: "Indore, Madhya Pradesh" });
  assert.equal(result.source.available, false);
  assert.equal(result.source.cropCoverage, null);
});

test("prompt labels all HORTSAP data as 2025 historical and excludes pesticide doses or current-alert claims", () => {
  const result = buildHortsapHistoricalContext({ crop: "Tomato", location: "Pune, Maharashtra" });
  assert.match(result.promptContext, /Reference year: 2025/);
  assert.match(result.promptContext, /historical district\/village aggregates/i);
  assert.match(result.promptContext, /Never say the pest is currently present or absent/i);
  assert.match(result.promptContext, /Never prescribe pesticide/i);
  assert.match(result.promptContext, /no statewide aggregate count is included/i);
  assert.equal(result.source.annualReportUrl, HORTSAP_ANNUAL_REPORT_2025_URL);
});

test("source table and observation records validate with the known published table area discrepancy documented", () => {
  const validation = validateHortsapHistoricalData();
  assert.deepEqual(validation, { valid: true, errors: [] });
  assert.equal(HORTSAP_CROP_COVERAGE.length, 9);
  assert.equal(HORTSAP_HISTORICAL_OBSERVATIONS.length, 27);
  assert.equal(HORTSAP_CROP_COVERAGE.reduce((sum, item) => sum + item.areaHa, 0), 776789);
});
