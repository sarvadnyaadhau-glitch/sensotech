import assert from "node:assert/strict";
import test from "node:test";
import {
  BHOOMI_SOIL_FERTILITY_LAYERS_2025,
  BHOOMI_SOIL_RESOURCE_SCALES,
  buildIcarBhoomiSoilReference,
  ICAR_NBSSLUP_BHOOMI_SERVICES_URL,
} from "./icar-nbsslup-bhoomi-soil-reference.ts";

test("registers the official ICAR-NBSS&LUP BHOOMI catalogue without claiming map ingestion", () => {
  const source = buildIcarBhoomiSoilReference();
  assert.equal(source.registered, true);
  assert.equal(source.dataIngested, false);
  assert.equal(source.directApiVerified, false);
  assert.equal(source.farmSpecificValuesAvailable, false);
  assert.equal(source.recommendationReady, false);
  assert.match(source.portalUrl, /^https:\/\/bhoomigeoportal-nbsslup\.in\//);
  assert.equal(source.servicesCatalogueUrl, ICAR_NBSSLUP_BHOOMI_SERVICES_URL);
  assert.equal(source.fertilityLayers.length, 8);
  assert.ok(source.fertilityLayers.every((layer) => layer.year === 2025));
});

test("lists only the 2025 mapped nutrients published by the BHOOMI catalogue", () => {
  const labels = BHOOMI_SOIL_FERTILITY_LAYERS_2025.map((layer) => layer.label);
  assert.deepEqual(labels, [
    "Soil pH",
    "Soil Organic Carbon",
    "Available Sulphur",
    "Available Zinc",
    "Available Iron",
    "Available Copper",
    "Available Manganese",
    "Available Boron",
  ]);
  assert.equal(labels.some((label) => /nitrogen|phosphorus|potassium|\bNPK\b/i.test(label)), false);
  assert.equal(labels.some((label) => /electrical conductivity|\bEC\b/i.test(label)), false);
  assert.equal(sourceLabelForSulphur(), "Soil Sulphar - 2025");
});

function sourceLabelForSulphur() {
  return BHOOMI_SOIL_FERTILITY_LAYERS_2025.find((layer) => layer.id === "soil-sulphur-2025")?.portalLabel;
}

test("preserves scale and coverage metadata without inventing Maharashtra coverage", () => {
  assert.deepEqual(BHOOMI_SOIL_RESOURCE_SCALES.map((item) => item.scale), ["1:1M", "1:250K", "1:50K", "1:10K"]);
  const source = buildIcarBhoomiSoilReference();
  assert.equal(source.catalogueGaps.layerSpecificMaharashtraCoverageUnverified, true);
  assert.equal(source.catalogueGaps.directFeatureOrRasterDownloadEndpointUnverified, true);
  assert.match(source.notice, /not this farm's laboratory soil test/);
  assert.match(source.notice, /Do not infer NPK or EC/);
  assert.match(source.notice, /Do not .* calculate fertilizer/i);
});
