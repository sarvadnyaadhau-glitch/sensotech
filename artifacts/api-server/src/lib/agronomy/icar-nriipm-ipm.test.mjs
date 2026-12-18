import test from "node:test";
import assert from "node:assert/strict";
import { buildIpmContext } from "./icar-nriipm-ipm.ts";

test("Jalna cotton receives the locally validated Maharashtra cotton IPM module", () => {
  const context = buildIpmContext({ crop: "Cotton", location: "Wakhari, Jalna, Maharashtra" });
  assert.equal(context.localModules.length, 1);
  assert.equal(context.localModules[0].id, "nriipm-cotton-jalna-2018-2022");
  assert.match(context.promptContext, /border crops and intercrops/i);
  assert.match(context.promptContext, /pheromone-based pest monitoring/i);
  assert.match(context.localModules[0].sourceUrl, /CottonPinkBollworm\.pdf$/);
});

test("Akola cotton does not inherit the Jalna trial practices", () => {
  const context = buildIpmContext({ crop: "Cotton", location: "Mauli Farm, Akola, Maharashtra" });
  assert.equal(context.localModules.length, 0);
  assert.equal(context.regionalReferences.length, 1);
  assert.equal(context.regionalReferences[0].matchType, "regional-reference");
  assert.match(context.promptContext, /NOT LOCAL RECOMMENDATIONS/);
  assert.match(context.promptContext, /Do not transfer practices/);
  assert.doesNotMatch(context.promptContext, /border crops and intercrops/i);
});

test("Pune onion module is local but does not invent unpublished practice details", () => {
  const context = buildIpmContext({ crop: "Onion", location: "Pune, Maharashtra" });
  assert.equal(context.localModules.length, 1);
  assert.match(context.localModules[0].applicability, /does not publish the full practice list/i);
  assert.match(context.promptContext, /do not invent or infer an onion spray/i);
});

test("Bundelkhand chickpea practice context is restricted to its validated location", () => {
  const local = buildIpmContext({ crop: "Chana", location: "Jhansi, Uttar Pradesh" });
  assert.equal(local.localModules.length, 1);
  assert.match(local.promptContext, /pheromone traps, bird perches/i);
  assert.doesNotMatch(local.promptContext, /5%|ml\/l|kg\/ha|grams? per/i);

  const distant = buildIpmContext({ crop: "Chana", location: "Akola, Maharashtra" });
  assert.equal(distant.localModules.length, 0);
  assert.equal(distant.regionalReferences.length, 1);
  assert.doesNotMatch(distant.promptContext, /pheromone traps, bird perches/i);
});

test("green gram and black gram use the combined Jhansi/Jalaun module only in-region", () => {
  const context = buildIpmContext({ crop: "Urad", location: "Jalaun, Bundelkhand" });
  assert.equal(context.localModules[0].id, "nriipm-greengram-blackgram-jhansi-jalaun-2020-2022");
  assert.match(context.promptContext, /disease-tolerant cultivars/i);
  assert.match(context.promptContext, /sticky and pheromone traps/i);
});

test("pigeonpea synonyms resolve but the source is not turned into a treatment schedule", () => {
  const context = buildIpmContext({ crop: "Tur", location: "Kaushambi, Uttar Pradesh" });
  assert.equal(context.localModules[0].id, "nriipm-pigeonpea-kaushambi-2022-2025");
  assert.match(context.promptContext, /does not provide a complete field practice schedule/i);
  assert.doesNotMatch(context.promptContext, /spray at|apply .* pesticide/i);
});

test("maize trial from Udaipur is reference-only for Akola", () => {
  const context = buildIpmContext({ crop: "Maize", location: "Akola, Maharashtra" });
  assert.equal(context.localModules.length, 0);
  assert.equal(context.regionalReferences[0].id, "nriipm-maize-udaipur-2022-2024");
  assert.match(context.notice, /location-specific/i);
});

test("mango crop-stage guide returns non-chemical guidance and its own source", () => {
  const context = buildIpmContext({ crop: "Mango", location: "Akola, Maharashtra" });
  assert.equal(context.generalGuides.length, 1);
  assert.equal(context.generalGuides[0].matchType, "general-guide");
  assert.match(context.promptContext, /orchard hygiene/i);
  assert.match(context.generalGuides[0].sourceUrl, /crop-stage-wise-ipm/);
});

test("unknown crop gets only general ICAR IPM principles and no fabricated crop module", () => {
  const context = buildIpmContext({ crop: "not confirmed", location: "Akola, Maharashtra" });
  assert.equal(context.localModules.length, 0);
  assert.equal(context.regionalReferences.length, 0);
  assert.equal(context.generalGuides.length, 0);
  assert.match(context.promptContext, /No crop-specific ICAR-NRIIPM module was selected/);
});

test("AI context excludes pesticide products, numeric doses and chemical schedules", () => {
  const context = buildIpmContext({ crop: "Cotton", location: "Jalna, Maharashtra" });
  assert.doesNotMatch(context.promptContext, /chlorpyrifos|flonicamid|azadirachtin|thiamethoxam/i);
  assert.doesNotMatch(context.promptContext, /\b\d+(?:\.\d+)?\s*(?:kg|g|ml|litre|ppm)\b/i);
  assert.match(context.promptContext, /Never output pesticide or fungicide product names/i);
});
