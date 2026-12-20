import assert from "node:assert/strict";
import test from "node:test";
import { buildFarmRecommendationEvidenceContext } from "./farm-recommendation-evidence.ts";

const sourceInput = {
  pdkvSoilScience: "PDKV soil science matched record",
  pdkvAgresco2026: "PDKV AGRESCO 2026 crop practice",
  mpkv2026: "MPKV 2026 water-management evidence",
  vnmkv2026: "VNMKV 2026 variety-release record",
  dbskkv2023: "DBSKKV 2023 historical Konkan record",
  pocraVillageSoil: "PoCRA village-level ranges",
  cropsapSurveillance: "CROPSAP recent village observation",
  icarIpm: "ICAR-NRIIPM local IPM module",
  imdGkms: "IMD district bulletin",
  akolaDistrictBaseline: "Akola DES annual baseline",
  mahabeejSeedPortfolio: "MAHABEEJ variety catalogue",
  hortsapHistorical: "HORTSAP 2025 historical observation",
};

test("groups every matched source into the correct recommendation evidence section", () => {
  const context = buildFarmRecommendationEvidenceContext(sourceInput);

  for (const value of Object.values(sourceInput)) {
    assert.ok(context.includes(value), "Missing source context: " + value);
  }
  assert.match(context, /CROP PRODUCTION, SOIL MANAGEMENT AND UNIVERSITY RESEARCH/);
  assert.match(context, /CROP PROTECTION, PEST SURVEILLANCE AND WEATHER BULLETINS/);
  assert.match(context, /SEED AND VARIETY CATALOGUE REFERENCES/);
});

test("preserves source-quality restrictions and does not invent an evidence upgrade", () => {
  const context = buildFarmRecommendationEvidenceContext(sourceInput);
  assert.match(context, /never measurements from the selected farm/i);
  assert.match(context, /HORTSAP 2025 is historical context only/i);
  assert.match(context, /laboratory soil test/i);
  assert.match(context, /A variety-release or seed-catalogue entry identifies a variety/i);
});

test("omits empty source blocks while keeping decision safeguards", () => {
  const context = buildFarmRecommendationEvidenceContext({
    ...sourceInput,
    mpkv2026: "",
    cropsapSurveillance: "   ",
  });
  assert.doesNotMatch(context, /MPKV 2026 water-management evidence/);
  assert.doesNotMatch(context, /CROPSAP recent village observation/);
  assert.match(context, /Use relevant matched records/i);
});
