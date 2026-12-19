import assert from "node:assert/strict";
import test from "node:test";
import { buildFarmAiActionPlanSourceMetadata } from "./farm-ai-source-metadata.ts";

const base = {
  sensorFresh: true,
  weatherAvailable: true,
  satelliteAvailable: false,
  cameraScanAvailable: true,
  pdkvAdvisories: [],
  pdkv2026Recommendations: [],
  mpkv2026Recommendations: [],
  vnmkv2026VarietyReferences: [],
  pocraSoilContext: { available: false },
  cropsapContext: { available: false },
  ipmContext: { available: true },
};

test("includes VNMKV variety references in action-plan source metadata", () => {
  const reference = {
    id: "vnmkv-soybean-variety",
    title: "Official VNMKV variety-release reference",
  };
  const sources = buildFarmAiActionPlanSourceMetadata({
    ...base,
    vnmkv2026VarietyReferences: [reference],
  });

  assert.deepEqual(sources.vnmkv2026VarietyReferences, [reference]);
  assert.deepEqual(sources.pdkvAdvisories, []);
  assert.deepEqual(sources.mpkv2026Recommendations, []);
});

test("keeps VNMKV provenance explicit when the action plan uses safe fallback", () => {
  const sources = buildFarmAiActionPlanSourceMetadata({
    ...base,
    sensorFresh: false,
    weatherAvailable: false,
    cameraScanAvailable: false,
    vnmkv2026VarietyReferences: [],
    fallback: true,
  });

  assert.deepEqual(sources.vnmkv2026VarietyReferences, []);
  assert.equal(sources.fallback, true);
});
