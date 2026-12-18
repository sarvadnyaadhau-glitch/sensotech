import assert from "node:assert/strict";
import test from "node:test";
import {
  buildMpkv2026Context,
  MPKV_2026_INDEXED_RECORD_COUNT,
  MPKV_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT,
  MPKV_2026_MISSING_RECOMMENDATION_NUMBERS,
  MPKV_2026_OFFICIAL_NUMBERED_RECOMMENDATION_COUNT,
} from "./mpkv-rahuri-2026.ts";

const base = {
  crop: "Sesame",
  cropStage: "vegetative",
  soilType: "medium black soil",
  irrigationMethod: "rainfed",
  location: "Akola, Maharashtra",
  season: "kharif",
  cropSequence: "",
  productionSystem: "conventional",
  cropPurpose: "",
};

function ids(result) {
  return result.matchedRecommendations.map((item) => item.id);
}

test("indexes a selected, traceable subset of the official 78 numbered MPKV recommendations", () => {
  assert.equal(MPKV_2026_OFFICIAL_NUMBERED_RECOMMENDATION_COUNT, 78);
  assert.equal(MPKV_2026_INDEXED_RECORD_COUNT, 61);
  assert.equal(MPKV_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT, 61);
  assert.equal(MPKV_2026_MISSING_RECOMMENDATION_NUMBERS.length, 17);
});

test("kharif sesame nutrient-management reference matches Maharashtra farms", () => {
  const result = buildMpkv2026Context(base);
  const item = result.matchedRecommendations.find((x) => x.id === "mpkv-2026-kharif-sesame");
  assert.ok(item);
  assert.equal(item.sourceRecommendationNumber, 7);
  assert.match(item.sourceUrl, /20261027_115327/);
  assert.match(item.sourcePage, /PDF page 1/);
});

test("Western Maharashtra bamboo recommendation matches Nashik but not Akola", () => {
  const nashik = buildMpkv2026Context({
    ...base,
    crop: "Dendrocalamus strictus bamboo",
    location: "Nashik, Maharashtra",
  });
  const akola = buildMpkv2026Context({
    ...base,
    crop: "Dendrocalamus strictus bamboo",
    location: "Akola, Maharashtra",
  });
  assert.ok(ids(nashik).includes("mpkv-2026-bamboo-carbon-western"));
  assert.ok(!ids(akola).includes("mpkv-2026-bamboo-carbon-western"));
});

test("Western Maharashtra little-millet recommendation does not generalize to Vidarbha", () => {
  const pune = buildMpkv2026Context({
    ...base,
    crop: "Little millet",
    location: "Pune, Maharashtra",
  });
  const wardha = buildMpkv2026Context({
    ...base,
    crop: "Little millet",
    location: "Wardha, Maharashtra",
  });
  assert.ok(ids(pune).includes("mpkv-2026-little-millet-western"));
  assert.ok(!ids(wardha).includes("mpkv-2026-little-millet-western"));
});

test("organic pigeonpea intercropping accepts soybean OR green gram as companion crop", () => {
  const soybean = buildMpkv2026Context({
    ...base,
    crop: "Pigeonpea",
    cropSequence: "Pigeonpea + soybean",
    productionSystem: "organic",
  });
  const moong = buildMpkv2026Context({
    ...base,
    crop: "Pigeonpea",
    cropSequence: "Pigeonpea + green gram",
    productionSystem: "organic",
  });
  const monocrop = buildMpkv2026Context({
    ...base,
    crop: "Pigeonpea",
    cropSequence: "Pigeonpea monocrop",
    productionSystem: "organic",
  });
  assert.ok(ids(soybean).includes("mpkv-2026-organic-pigeonpea-intercropping"));
  assert.ok(ids(moong).includes("mpkv-2026-organic-pigeonpea-intercropping"));
  assert.ok(!ids(monocrop).includes("mpkv-2026-organic-pigeonpea-intercropping"));
});

test("saline-sodic soybean-wheat system requires both sequence and soil conditions", () => {
  const matched = buildMpkv2026Context({
    ...base,
    crop: "Soybean",
    cropSequence: "Soybean followed by wheat",
    soilType: "saline sodic soil",
  });
  const wrongSoil = buildMpkv2026Context({
    ...base,
    crop: "Soybean",
    cropSequence: "Soybean followed by wheat",
    soilType: "normal black soil",
  });
  const wrongSequence = buildMpkv2026Context({
    ...base,
    crop: "Soybean",
    cropSequence: "Soybean followed by chickpea",
    soilType: "saline sodic soil",
  });
  assert.ok(ids(matched).includes("mpkv-2026-saline-sodic-soybean-wheat"));
  assert.ok(!ids(wrongSoil).includes("mpkv-2026-saline-sodic-soybean-wheat"));
  assert.ok(!ids(wrongSequence).includes("mpkv-2026-saline-sodic-soybean-wheat"));
});

test("summer brinjal fertigation reference requires summer season and drip/fertigation", () => {
  const matched = buildMpkv2026Context({
    ...base,
    crop: "Brinjal",
    season: "summer",
    irrigationMethod: "drip fertigation",
  });
  const kharif = buildMpkv2026Context({
    ...base,
    crop: "Brinjal",
    season: "kharif",
    irrigationMethod: "drip fertigation",
  });
  const flood = buildMpkv2026Context({
    ...base,
    crop: "Brinjal",
    season: "summer",
    irrigationMethod: "flood irrigation",
  });
  assert.ok(ids(matched).includes("mpkv-2026-summer-brinjal-fertigation"));
  assert.ok(!ids(kharif).includes("mpkv-2026-summer-brinjal-fertigation"));
  assert.ok(!ids(flood).includes("mpkv-2026-summer-brinjal-fertigation"));
});

test("garlic and okra crop coefficients only match the named crop", () => {
  const garlic = buildMpkv2026Context({ ...base, crop: "Garlic", location: "Pune, Maharashtra" });
  const okra = buildMpkv2026Context({ ...base, crop: "Okra", location: "Pune, Maharashtra" });
  assert.ok(ids(garlic).includes("mpkv-2026-garlic-crop-coefficient"));
  assert.ok(!ids(garlic).includes("mpkv-2026-okra-crop-coefficient"));
  assert.ok(ids(okra).includes("mpkv-2026-okra-crop-coefficient"));
  assert.ok(!ids(okra).includes("mpkv-2026-garlic-crop-coefficient"));
});

test("Solapur rainfall-intensity design constants do not generalize to Akola", () => {
  const solapur = buildMpkv2026Context({
    ...base,
    crop: "Solapur rainfall intensity",
    location: "Solapur, Maharashtra",
    cropPurpose: "water harvesting design",
  });
  const akola = buildMpkv2026Context({
    ...base,
    crop: "Solapur rainfall intensity",
    location: "Akola, Maharashtra",
    cropPurpose: "water harvesting design",
  });
  assert.ok(ids(solapur).includes("mpkv-2026-solapur-rainfall-intensity"));
  assert.ok(!ids(akola).includes("mpkv-2026-solapur-rainfall-intensity"));
});

test("okra pest-management record requires an explicit relevant pest-management purpose", () => {
  const field = buildMpkv2026Context({
    ...base,
    crop: "Okra",
    cropPurpose: "general crop guidance",
  });
  const pest = buildMpkv2026Context({
    ...base,
    crop: "Okra",
    cropPurpose: "aphid and jassid pest management",
  });
  assert.ok(!ids(field).includes("mpkv-2026-okra-ipm"));
  assert.ok(ids(pest).includes("mpkv-2026-okra-ipm"));
});

test("Phule Garud is described as an assessment aid, not a veterinary diagnosis", () => {
  const result = buildMpkv2026Context({
    ...base,
    crop: "Cow",
    cropPurpose: "breed recognition and body condition score",
  });
  const item = result.matchedRecommendations.find((x) => x.id === "mpkv-2026-phule-garud-cow-assessment");
  assert.ok(item);
  assert.match(item.verificationStatus, /Official MPKV/i);
  assert.match(result.promptContext, /not a standalone veterinary diagnosis/i);
});

test("Phule Vikram chickpea package evidence is not expressed as a guaranteed yield", () => {
  const result = buildMpkv2026Context({
    ...base,
    crop: "Chickpea",
    cropPurpose: "Phule Vikram integrated technology package",
  });
  const item = result.matchedRecommendations.find((x) => x.id === "mpkv-2026-phule-vikram-chickpea-package");
  assert.ok(item);
  assert.match(result.promptContext, /not guarantees/i);
  assert.doesNotMatch(result.promptContext, /30\.30%|45\.15%/);
});

test("cotton jassid breeding donors are not marketed as released commercial varieties", () => {
  const result = buildMpkv2026Context({
    ...base,
    crop: "Cotton",
    cropPurpose: "jassid resistance breeding donor",
  });
  const item = result.matchedRecommendations.find((x) => x.id === "mpkv-2026-cotton-jassid-resistance-donors");
  assert.ok(item);
  assert.match(item.applicability, /breeding/);
  assert.match(result.promptContext, /not be presented as released or commercially registered products/i);
});

test("sourceDetail, pesticide doses, fertilizer quantities and drone settings never enter MPKV prompt context", () => {
  const pest = buildMpkv2026Context({
    ...base,
    crop: "Chickpea",
    cropPurpose: "pod borer drone spraying pest management",
  });
  const nutrition = buildMpkv2026Context({
    ...base,
    crop: "Turmeric",
    productionSystem: "organic",
    season: "kharif",
  });
  assert.ok(ids(pest).includes("mpkv-2026-chickpea-pod-borer-drone"));
  assert.ok(ids(nutrition).includes("mpkv-2026-organic-turmeric"));
  for (const context of [pest, nutrition]) {
    assert.doesNotMatch(context.promptContext, /sourceDetail/i);
    assert.doesNotMatch(context.promptContext, /500 ml|30 ml|25 litres|5 kg|N:P2O5:K2O/i);
  }
});
