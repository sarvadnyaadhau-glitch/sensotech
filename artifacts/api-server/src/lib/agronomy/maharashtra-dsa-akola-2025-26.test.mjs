import assert from "node:assert/strict";
import test from "node:test";
import {
  AKOLA_DSA_2025_26_URL,
  buildAkolaDsa2025_26Context,
  validateAkolaDsaPilotData,
} from "./maharashtra-dsa-akola-2025-26.ts";

test("serves only the explicitly matched Akola DSA pilot", () => {
  const context = buildAkolaDsa2025_26Context("Mauli Farm, Akola, Maharashtra");
  assert.equal(context.source.available, true);
  assert.equal(context.source.district, "Akola");
  assert.equal(context.source.referenceYear, "2025-26");
  assert.equal(context.source.issueDate, "2026-12-15");
  assert.equal(context.source.sourceUrl, AKOLA_DSA_2025_26_URL);

  const outside = buildAkolaDsa2025_26Context("Nanded, Maharashtra");
  assert.equal(outside.source.available, false);
  assert.equal(outside.source.district, "Nanded");
  assert.deepEqual(outside.source.cropAreas, []);
  assert.match(outside.promptContext, /do not substitute another district/i);
});

test("retains the selected annual land-use and crop-area figures with provenance", () => {
  const { source } = buildAkolaDsa2025_26Context("Akola");
  assert.deepEqual(source.landUse, {
    totalGeographicalAreaHa: 549946,
    cultivableAreaHa: 382252.43,
    areaSownMoreThanOnceHa: 85486.76,
    sourceTable: "5.1",
    printedPage: "101",
  });
  assert.deepEqual(source.cropAreas.map((item) => [item.category, item.areaHa]), [
    ["Food-grain crops", 123082],
    ["Pulse crops", 103369],
    ["Cotton", 87587],
  ]);
  assert.ok(source.cropAreas.every((item) => item.sourceTable === "5.2" && item.printedPage === "103"));
  assert.equal(source.provisional, true);
});

test("includes only selected taluka-wise yield rows and their original unit", () => {
  const { source } = buildAkolaDsa2025_26Context("Akola");
  assert.deepEqual(source.cropYields.map((series) => series.crop), [
    "Soybean",
    "Cotton",
    "Chickpea (Harbhara)",
    "Green gram (Moong)",
  ]);
  assert.ok(source.cropYields.every((series) => series.unit === "kg/ha" && series.sourceTable === "5.5"));
  assert.equal(source.cropYields[0].talukaValues.length, 7);
  assert.equal(source.cropYields[0].talukaValues.find((item) => item.taluka === "Akola")?.value, 897.56);
  assert.equal(source.cropYields[1].talukaValues.find((item) => item.taluka === "Akola")?.value, 335.05);
  assert.equal(source.cropYields[2].talukaValues.find((item) => item.taluka === "Akola")?.value, 1181.1);
  assert.equal(source.cropYields[3].talukaValues.length, 5);
});

test("retains source rainfall values and reconciles the reported deviation", () => {
  const { source } = buildAkolaDsa2025_26Context("Akola");
  assert.equal(source.rainfall.length, 8);
  const akola = source.rainfall.find((row) => row.taluka === "Akola");
  assert.ok(akola);
  assert.equal(akola.averageRainfallMm, 703);
  assert.equal(akola.referenceYearRainfallMm, 660);
  assert.equal(akola.deviationPercent, -6.12);
  assert.equal(source.rainfall.find((row) => row.taluka === "District average")?.referenceYearRainfallMm, 727.7);
  assert.equal(source.rainfall.every((row) => row.averageRainDays >= 0 && row.referenceYearRainDays >= 0), true);
});

test("marks un-ingested tables and blocks unsafe farm-level inference", () => {
  const context = buildAkolaDsa2025_26Context("Akola");
  assert.deepEqual(context.source.notIngestedTables.map((item) => item.table), ["5.3", "5.4", "5.6", "5.7", "5.8"]);
  assert.match(context.promptContext, /not a live field reading/i);
  assert.match(context.promptContext, /Never infer farm-level yield, soil NPK, pH, EC/i);
  assert.match(context.promptContext, /Never use area or yield statistics to declare a crop suitable/i);
  assert.match(context.promptContext, /Do not invent or paraphrase their values/i);
});

test("the checked pilot values pass deterministic data-quality checks", () => {
  assert.deepEqual(validateAkolaDsaPilotData(), { valid: true, errors: [] });
});
