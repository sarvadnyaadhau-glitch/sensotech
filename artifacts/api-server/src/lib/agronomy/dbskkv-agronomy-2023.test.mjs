import assert from "node:assert/strict";
import test from "node:test";
import {
  buildDbskkvAgronomy2023Context,
  DBSKKV_AGRONOMY_2023_INDEXED_DISTRICT_COUNT,
} from "./dbskkv-agronomy-2023.ts";

test("indexes only the four named Konkan districts from the 2023 agronomy tables", () => {
  assert.equal(DBSKKV_AGRONOMY_2023_INDEXED_DISTRICT_COUNT, 4);
});

test("matches Kharif rice reference for Ratnagiri with the source year and caveat", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Paddy",
    location: "Ratnagiri, Maharashtra, India",
    season: "Kharif",
  });
  assert.equal(result.matchedRecommendations.length, 1);
  assert.equal(result.matchedRecommendations[0].sourceYear, 2023);
  assert.equal(result.matchedRecommendations[0].district, "Ratnagiri");
  assert.equal(result.matchedRecommendations[0].sowingWindows.length, 2);
  assert.match(result.promptContext, /historical 2023 research references/i);
  assert.match(result.promptContext, /never tell a farmer to sow now/i);
});

test("matches only the explicitly named district, not a different Konkan district", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Rice",
    location: "Thane, Maharashtra",
    season: "Kharif",
  });
  assert.equal(result.matchedRecommendations.length, 0);
});

test("never generalizes Konkan references to Akola or other Vidarbha locations", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Rice",
    location: "Akola, Maharashtra",
    season: "Kharif",
  });
  assert.equal(result.matchedRecommendations.length, 0);
  assert.match(result.promptContext, /Do not generalize DBSKKV Konkan references/i);
});

test("does not match non-rice crops", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Soybean",
    location: "Ratnagiri, Maharashtra",
    season: "Kharif",
  });
  assert.equal(result.matchedRecommendations.length, 0);
});

test("does not show the Kharif reference in a confirmed Rabi season", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Rice",
    location: "Raigad, Maharashtra",
    season: "Rabi",
  });
  assert.equal(result.matchedRecommendations.length, 0);
});

test("preserves the historical-source limitation on every matched source card", () => {
  const result = buildDbskkvAgronomy2023Context({
    crop: "Dhan",
    location: "Palghar, Maharashtra",
  });
  assert.equal(result.matchedRecommendations.length, 1);
  assert.equal(result.matchedRecommendations[0].kind, "historical-kharif-rice-sowing-reference");
  assert.match(result.matchedRecommendations[0].verificationStatus, /not a 2026–27 or current-season advisory/i);
  assert.match(result.matchedRecommendations[0].sourceUrl, /api\.dbskkv\.org/);
});
