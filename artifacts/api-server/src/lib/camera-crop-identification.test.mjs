import assert from "node:assert/strict";
import test from "node:test";
import {
  cropNameForOfficialEvidence,
  farmerProvidedCropIdentification,
  normalizeImageCropIdentification,
} from "./camera-crop-identification.ts";

test("accepts a high-confidence visual crop identification for official evidence lookup", () => {
  const identification = normalizeImageCropIdentification({
    cropName: "Cotton",
    scientificName: "Gossypium hirsutum",
    confidence: "high",
    visibleEvidence: "Broad lobed leaves and visible cotton bolls.",
    alternatives: ["Okra"],
  });

  assert.equal(identification.cropName, "Cotton");
  assert.equal(identification.confidence, "high");
  assert.equal(cropNameForOfficialEvidence(identification), "Cotton");
  assert.deepEqual(identification.alternatives, ["Okra"]);
});

test("keeps medium-confidence crop tentative and blocks official crop matching", () => {
  const identification = normalizeImageCropIdentification({
    cropName: "Soybean",
    confidence: "medium",
    visibleEvidence: "Leaf shape is suggestive but flowers are not visible.",
  });

  assert.equal(identification.cropName, "Soybean");
  assert.equal(identification.confidence, "medium");
  assert.equal(cropNameForOfficialEvidence(identification), "");
});

test("suppresses a low-confidence crop candidate instead of showing it as a guess", () => {
  const identification = normalizeImageCropIdentification({
    cropName: "Cotton",
    confidence: "low",
    alternatives: ["Okra"],
  });

  assert.equal(identification.cropName, "");
  assert.equal(identification.confidence, "low");
  assert.deepEqual(identification.alternatives, []);
  assert.equal(cropNameForOfficialEvidence(identification), "");
});

test("does not invent a crop name when the image model cannot identify it", () => {
  const identification = normalizeImageCropIdentification({
    cropName: "Unknown",
    confidence: "high",
    alternatives: ["", "unknown"],
  });

  assert.equal(identification.cropName, "");
  assert.equal(identification.confidence, "low");
  assert.equal(cropNameForOfficialEvidence(identification), "");
  assert.deepEqual(identification.alternatives, []);
});

test("trusts the farmer-provided crop name without visual guessing", () => {
  const identification = farmerProvidedCropIdentification("  Soybean  ");

  assert.equal(identification.cropName, "Soybean");
  assert.equal(identification.source, "farmer");
  assert.equal(identification.confidence, "provided");
  assert.equal(cropNameForOfficialEvidence(identification), "Soybean");
});
