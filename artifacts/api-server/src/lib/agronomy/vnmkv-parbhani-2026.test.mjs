import assert from "node:assert/strict";
import test from "node:test";
import {
  buildVnmkv2026Context,
  VNMKV_2026_APPROVED_TECHNOLOGY_RECOMMENDATION_COUNT,
  VNMKV_2026_INDEXED_VARIETY_REFERENCE_COUNT,
} from "./vnmkv-parbhani-2026.ts";

const base = {
  crop: "Soybean",
  location: "Parbhani, Maharashtra",
};

test("indexes only the five variety names disclosed by VNMKV's 2026 profile", () => {
  assert.equal(VNMKV_2026_APPROVED_TECHNOLOGY_RECOMMENDATION_COUNT, 41);
  assert.equal(VNMKV_2026_INDEXED_VARIETY_REFERENCE_COUNT, 5);
});

test("matches MAUS 791 for a soybean farm in VNMKV jurisdiction", () => {
  const result = buildVnmkv2026Context(base);
  assert.equal(result.matchedRecommendations.length, 1);
  assert.equal(result.matchedRecommendations[0].id, "vnmkv-2026-soybean-maus-791");
  assert.match(result.matchedRecommendations[0].sourceUrl, /VNMKV_Profile_2026\.pdf/);
});

test("matches the Rajkesar mango reference in Marathwada", () => {
  const result = buildVnmkv2026Context({
    crop: "Mango",
    location: "Nanded, Maharashtra",
  });
  assert.ok(result.matchedRecommendations.some((x) => x.id === "vnmkv-2026-mango-rajkesar"));
});

test("matches Parbhani vegetable variety names by crop in Marathwada", () => {
  const crops = [
    ["Muskmelon", "vnmkv-2026-muskmelon-parbhani"],
    ["Bottle Gourd", "vnmkv-2026-bottle-gourd-parbhani"],
    ["Bitter Gourd", "vnmkv-2026-bitter-gourd-parbhani"],
  ];
  for (const [crop, id] of crops) {
    const result = buildVnmkv2026Context({ crop, location: "Latur, Maharashtra" });
    assert.ok(result.matchedRecommendations.some((x) => x.id === id));
  }
});

test("does not generalize VNMKV regional references to Akola or other Vidarbha locations", () => {
  const result = buildVnmkv2026Context({
    crop: "Soybean",
    location: "Akola, Maharashtra",
  });
  assert.equal(result.matchedRecommendations.length, 0);
});

test("recognizes legacy and current names for Marathwada districts", () => {
  for (const location of ["Aurangabad, Maharashtra", "Dharashiv, Maharashtra", "Osmanabad, Maharashtra"]) {
    const result = buildVnmkv2026Context({ crop: "Mango", location });
    assert.equal(result.matchedRecommendations.length, 1);
  }
});

test("does not invent a variety match for an unindexed crop", () => {
  const result = buildVnmkv2026Context({
    crop: "Cotton",
    location: "Parbhani, Maharashtra",
  });
  assert.equal(result.matchedRecommendations.length, 0);
  assert.match(result.promptContext, /no indexed variety reference matched/i);
});

test("farmer prompt labels VNMKV records as release evidence, not crop suitability", () => {
  const result = buildVnmkv2026Context(base);
  assert.match(result.promptContext, /Do not claim crop suitability/i);
  assert.match(result.promptContext, /do not treat these variety references as a crop ranking/i);
  assert.doesNotMatch(result.promptContext, /yield potential|kg\/ha|fertilizer rate|spray dose/i);
});

test("matched references preserve explicit public-source limitations", () => {
  const result = buildVnmkv2026Context(base);
  const item = result.matchedRecommendations[0];
  assert.equal(item.approvalMeeting, "54th Joint AGRESCO 2026");
  assert.equal(item.sourcePage, "VNMKV Profile /21");
  assert.match(item.verificationStatus, /does not specify notified zone, season/i);
});
