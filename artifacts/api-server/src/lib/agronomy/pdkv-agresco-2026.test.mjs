import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPdkvAgresco2026Context,
  PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT,
  PDKV_AGRESCO_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT,
  PDKV_AGRESCO_2026_MISSING_RECOMMENDATION_NUMBERS,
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

test("indexes all 76 numbered crop-production recommendations plus seven released varieties", () => {
  assert.equal(PDKV_AGRESCO_2026_OFFICIAL_CROP_TECH_RECOMMENDATION_COUNT, 76);
  assert.equal(PDKV_AGRESCO_2026_INDEXED_NUMBERED_RECOMMENDATION_COUNT, 76);
  assert.deepEqual(PDKV_AGRESCO_2026_MISSING_RECOMMENDATION_NUMBERS, []);
  assert.equal(PDKV_AGRESCO_2026_INDEXED_RECORD_COUNT, 83);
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


test("green gram seed-treatment record matches the exact PDKV Rhizobium isolate reference", () => {
  const result = buildPdkvAgresco2026Context({
    ...base,
    crop: "Green gram",
    cropStage: "pre-sowing seed treatment",
  });
  const record = result.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-green-gram-rhizobium-seed-treatment",
  );
  assert.ok(record);
  assert.equal(record.sourceRecommendationNumber, 37);
});

test("pigeonpea pod-fly record requires a matching pod-formation stage", () => {
  const beforePods = buildPdkvAgresco2026Context({
    ...base,
    crop: "Pigeonpea",
    cropStage: "flowering",
  });
  const podStage = buildPdkvAgresco2026Context({
    ...base,
    crop: "Pigeonpea",
    cropStage: "50% pod formation",
  });
  assert.ok(!ids(beforePods).includes("pdkv-2026-pigeonpea-pod-fly"));
  assert.ok(ids(podStage).includes("pdkv-2026-pigeonpea-pod-fly"));
  const record = podStage.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-pigeonpea-pod-fly",
  );
  assert.match(record.title, /pod-fly/i);
});

test("stored-pulse UV reference is limited to a post-harvest storage context", () => {
  const fieldCrop = buildPdkvAgresco2026Context({
    ...base,
    crop: "Bengal Gram",
    cropStage: "vegetative",
  });
  const storedCrop = buildPdkvAgresco2026Context({
    ...base,
    crop: "Bengal Gram",
    cropStage: "post-harvest storage",
  });
  assert.ok(!ids(fieldCrop).includes("pdkv-2026-stored-pulse-uv-beetle-control"));
  assert.ok(ids(storedCrop).includes("pdkv-2026-stored-pulse-uv-beetle-control"));
  assert.doesNotMatch(storedCrop.promptContext, /60 minutes|10 centimetres|10 cm/i);
});

test("nutrition-garden evidence matches household garden requests, not normal crop fields", () => {
  const field = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    cropStage: "vegetative",
  });
  const garden = buildPdkvAgresco2026Context({
    ...base,
    crop: "Nutrition garden",
    cropStage: "kitchen garden",
  });
  assert.ok(!ids(field).includes("pdkv-2026-nutrition-garden-extension"));
  assert.ok(ids(garden).includes("pdkv-2026-nutrition-garden-extension"));
});

test("West Vidarbha mustard demonstration evidence is region-specific", () => {
  const akola = buildPdkvAgresco2026Context({
    ...base,
    crop: "Mustard",
    cropStage: "farmer training and demonstration",
    location: "Akola, Maharashtra",
  });
  const nashik = buildPdkvAgresco2026Context({
    ...base,
    crop: "Mustard",
    cropStage: "farmer training and demonstration",
    location: "Nashik, Maharashtra",
  });
  assert.ok(ids(akola).includes("pdkv-2026-west-vidarbha-mustard-demonstration"));
  assert.ok(!ids(nashik).includes("pdkv-2026-west-vidarbha-mustard-demonstration"));
});

test("PDKV extension outcomes are labelled as evidence, not individual-farm guarantees", () => {
  const result = buildPdkvAgresco2026Context({
    ...base,
    crop: "Mustard",
    cropStage: "farmer training and demonstration",
  });
  const record = result.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-west-vidarbha-mustard-demonstration",
  );
  assert.ok(record);
  assert.match(record.applicability, /West Vidarbha/i);
  assert.match(record.verificationStatus, /Official PDKV PDF/i);
});


test("pre-existing crop-practice records retain their official numbered AGRESCO references", () => {
  const soybean = buildPdkvAgresco2026Context({
    ...base,
    crop: "Soybean",
    cropStage: "vegetative",
  });
  const mustard = buildPdkvAgresco2026Context({
    ...base,
    crop: "Mustard",
    cropStage: "vegetative",
    season: "rabi",
  });
  const chitosan = soybean.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-soybean-chitosan-copper-nano",
  );
  const mustardPractice = mustard.matchedRecommendations.find(
    (item) => item.id === "pdkv-2026-mustard-nutrient-management",
  );
  assert.equal(chitosan?.sourceRecommendationNumber, 1);
  assert.equal(mustardPractice?.sourceRecommendationNumber, 18);
});


test("Urdbean/wheat soil-management research requires deep black soil context", () => {
  const suitable = buildPdkvAgresco2026Context({
    ...base,
    crop: "Wheat",
    soilType: "deep black soil",
  });
  const unspecified = buildPdkvAgresco2026Context({
    ...base,
    crop: "Wheat",
    soilType: "black soil",
  });
  assert.ok(ids(suitable).includes("pdkv-2026-deep-black-soil-urdbean-wheat-organic-n"));
  assert.ok(!ids(unspecified).includes("pdkv-2026-deep-black-soil-urdbean-wheat-organic-n"));
});

test("value-addition references require a processing purpose and are not shown as crop prescriptions", () => {
  const fieldAdvice = buildPdkvAgresco2026Context({
    ...base,
    crop: "Dragon fruit",
    cropPurpose: "field cultivation",
  });
  const processing = buildPdkvAgresco2026Context({
    ...base,
    crop: "Dragon fruit",
    cropPurpose: "jam processing",
  });
  assert.ok(!ids(fieldAdvice).includes("pdkv-2026-dragonfruit-hardfruit-jam"));
  assert.ok(ids(processing).includes("pdkv-2026-dragonfruit-hardfruit-jam"));
  assert.match(processing.promptContext, /value-addition|value addition|processing/i);
});

test("Kaveri poultry Azolla record only matches livestock-feed requests", () => {
  const cropQuery = buildPdkvAgresco2026Context({
    ...base,
    crop: "Kaveri poultry",
    cropPurpose: "normal field crop",
  });
  const feedQuery = buildPdkvAgresco2026Context({
    ...base,
    crop: "Kaveri poultry",
    cropPurpose: "poultry feed",
  });
  assert.ok(!ids(cropQuery).includes("pdkv-2026-kaveri-poultry-azolla-feed"));
  assert.ok(ids(feedQuery).includes("pdkv-2026-kaveri-poultry-azolla-feed"));
});

test("custard-apple post-harvest treatment only matches preservation requests", () => {
  const field = buildPdkvAgresco2026Context({
    ...base,
    crop: "Custard apple",
    cropPurpose: "orchard crop production",
  });
  const storage = buildPdkvAgresco2026Context({
    ...base,
    crop: "Custard apple",
    cropPurpose: "post-harvest shelf life storage",
  });
  assert.ok(!ids(field).includes("pdkv-2026-custard-apple-uv-preservation"));
  assert.ok(ids(storage).includes("pdkv-2026-custard-apple-uv-preservation"));
  assert.doesNotMatch(storage.promptContext, /5 minute|15 cm|70% edible wax/i);
});

test("sericulture enterprise record requires a silk/market purpose", () => {
  const crop = buildPdkvAgresco2026Context({
    ...base,
    crop: "Sericulture",
    cropPurpose: "general farm planning",
  });
  const market = buildPdkvAgresco2026Context({
    ...base,
    crop: "Sericulture",
    cropPurpose: "sericulture market access",
  });
  assert.ok(!ids(crop).includes("pdkv-2026-vidarbha-sericulture-market"));
  assert.ok(ids(market).includes("pdkv-2026-vidarbha-sericulture-market"));
});

test("new equipment and research-evidence records do not expose source-only operating settings", () => {
  const drone = buildPdkvAgresco2026Context({
    ...base,
    crop: "Cotton",
    cropPurpose: "drone sprayer equipment",
  });
  assert.ok(ids(drone).includes("pdkv-2026-cotton-drone-sprayer-equipment"));
  assert.doesNotMatch(drone.promptContext, /25 litres per hectare|4 m\/s|2 metres above/i);

  const isolate = buildPdkvAgresco2026Context({
    ...base,
    crop: "Metarhizium anisopliae",
    cropPurpose: "PDKV-MM-2 microbial isolate",
  });
  assert.ok(ids(isolate).includes("pdkv-2026-metarhizium-mm2-isolate"));
  assert.match(isolate.promptContext, /not confirmation of a registered commercial bio-input/i);
});
