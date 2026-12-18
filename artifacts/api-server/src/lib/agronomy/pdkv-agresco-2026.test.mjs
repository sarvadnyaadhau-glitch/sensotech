import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPdkvAgresco2026Context,
  PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT,
  PDKV_AGRESCO_2026_OFFICIAL_CROP_TECH_RECOMMENDATION_COUNT,
} from "./pdkv-agresco-2026.ts";

const base = {
  crop: "Bengal Gram",
  cropStage: "vegetative",
  soilType: "black soil",
  irrigationMethod: "rainfed",
  location: "Akola, Maharashtra",
  season: "rabi",
};

function ids(result) {
  return result.matchedRecommendations.map((item) => item.id);
}

test("indexes a substantial but explicitly partial subset of the official PDKV document", () => {
  assert.equal(PDKV_AGRESCO_2026_OFFICIAL_CROP_TECH_RECOMMENDATION_COUNT, 76);
  assert.ok(PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT >= 59);
  assert.ok(PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT > 25);
});

test("matches chickpea inoculant research to Bengal Gram and retains source number", () => {
  const result = buildPdkvAgresco2026Context(base);
  const record = result.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-chickpea-potash-mobilizing-inoculant",
  );
  assert.ok(record);
  assert.equal(record.sourceRecommendationNumber, 38);
  assert.match(record.sourceUrl, /Recom-2026Marathi\.pdf/);
});

test("does not generalize Vidarbha agronomy practices to other Maharashtra regions", () => {
  const result = buildPdkvAgresco2026Context({
    ...base,
    location: "Jalgaon, Maharashtra",
  });
  assert.ok(!ids(result).includes("pdkv-2026-chickpea-potash-mobilizing-inoculant"));
});

test("organic cotton practice requires an explicitly organic production system", () => {
  const conventional = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    productionSystem: "conventional",
    irrigationMethod: "rainfed",
  });
  const organic = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    productionSystem: "organic",
    irrigationMethod: "rainfed",
  });
  assert.ok(!ids(conventional).includes("pdkv-2026-organic-cotton-manual-weeding"));
  assert.ok(ids(organic).includes("pdkv-2026-organic-cotton-manual-weeding"));
});

test("cotton defoliation reference requires the stated advanced boll-opening stage", () => {
  const early = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    cropStage: "flowering",
    irrigationMethod: "rainfed",
  });
  const mature = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    cropStage: "60% boll opening",
    irrigationMethod: "rainfed",
  });
  assert.ok(!ids(early).includes("pdkv-2026-cotton-defoliation"));
  assert.ok(ids(mature).includes("pdkv-2026-cotton-defoliation"));
});

test("Nagpur orange bahar practice requires Nagpur, drip and a matching crop stage", () => {
  const matched = buildPdkvAgresco2026Context({
    ...base,
    crop: "Nagpur orange",
    cropStage: "high-density Ambia bahar",
    irrigationMethod: "drip",
    location: "Nagpur, Maharashtra",
  });
  const wrongRegion = buildPdkvAgresco2026Context({
    ...base,
    crop: "Nagpur orange",
    cropStage: "high-density Ambia bahar",
    irrigationMethod: "drip",
    location: "Akola, Maharashtra",
  });
  assert.ok(ids(matched).includes("pdkv-2026-nagpur-orange-ambia-bahar-nutrition"));
  assert.ok(!ids(wrongRegion).includes("pdkv-2026-nagpur-orange-ambia-bahar-nutrition"));
});

test("mature high-density orange sensor-irrigation practice is not generalized to ordinary orchards", () => {
  const ordinary = buildPdkvAgresco2026Context({
    ...base,
    crop: "Nagpur orange",
    cropStage: "young orchard",
    irrigationMethod: "drip",
    location: "Nagpur, Maharashtra",
  });
  const mature = buildPdkvAgresco2026Context({
    ...base,
    crop: "Nagpur orange",
    cropStage: "mature high-density orchard",
    irrigationMethod: "drip",
    location: "Nagpur, Maharashtra",
  });
  assert.ok(!ids(ordinary).includes("pdkv-2026-nagpur-orange-sensor-irrigation"));
  assert.ok(ids(mature).includes("pdkv-2026-nagpur-orange-sensor-irrigation"));
});

test("farmer-facing prompt excludes sourceDetail and exact hazardous input rates", () => {
  const result = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    cropStage: "60% boll opening",
    irrigationMethod: "rainfed",
  });
  assert.ok(result.matchedRecommendations.length > 0);
  assert.doesNotMatch(result.promptContext, /sourceDetail/i);
  assert.doesNotMatch(result.promptContext, /500 ppm|400 ppm|649\.25|1\.875|30:60:30|10:45:45/i);
});

test("source metadata is preserved in matched references without exposing raw details", () => {
  const result = buildPdkvAgresco2026Context({
    ...base,
    crop: "soybean",
    cropStage: "vegetative",
  });
  const record = result.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-soybean-nano-sulphur",
  );
  assert.ok(record);
  assert.equal(record.sourceRecommendationNumber, 19);
  assert.equal(record.researchSeason, "2025-26");
  assert.equal(record.approvalYear, 2026);
  assert.ok(!JSON.stringify(record).includes("75 ppm"));
});
