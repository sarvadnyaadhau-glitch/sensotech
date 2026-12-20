import assert from "node:assert/strict";
import test from "node:test";
import {
  BHOONIDHI_COLLECTIONS,
  isAllowedBhoonidhiPreviewUrl,
  isBhoonidhiCollectionId,
  normalizeBhoonidhiScene,
  resolveAvailableBhoonidhiCollectionId,
} from "./satellite-bhoonidhi.ts";

test("registers NISAR and Resourcesat open-data collections", () => {
  assert.equal(BHOONIDHI_COLLECTIONS.length, 8);
  assert.equal(new Set(BHOONIDHI_COLLECTIONS.map((item) => item.collection)).size, 7);
  assert.equal(isBhoonidhiCollectionId("nisar-gslc"), true);
  assert.equal(isBhoonidhiCollectionId("resourcesat-liss4"), true);
  assert.equal(isBhoonidhiCollectionId("nisar-rslc"), true);
  assert.equal(isBhoonidhiCollectionId("eos04-surface-soil-moisture"), true);
  assert.equal(isBhoonidhiCollectionId("nisar-l4-soil-moisture"), true);
  assert.equal(isBhoonidhiCollectionId("planet-scope"), false);
});

test("resolves live Bhoonidhi collection IDs and legacy Beta aliases", () => {
  assert.equal(resolveAvailableBhoonidhiCollectionId("nisar-gslc", ["NISAR_SSAR_GSLC"]), "NISAR_SSAR_GSLC");
  assert.equal(resolveAvailableBhoonidhiCollectionId("nisar-gslc", ["NISAR_SSAR-Beta_GSLC"]), "NISAR_SSAR-Beta_GSLC");
  assert.equal(resolveAvailableBhoonidhiCollectionId("resourcesat-liss4", ["ResourceSat-2A_LISS4-MX70_L2"]), "ResourceSat-2A_LISS4-MX70_L2");
  assert.equal(resolveAvailableBhoonidhiCollectionId("eos04-surface-soil-moisture", []), null);
  assert.equal(resolveAvailableBhoonidhiCollectionId("nisar-l4-soil-moisture", ["NISAR_SSAR_SoilMoisture"]), "NISAR_SSAR_SoilMoisture");
  assert.equal(resolveAvailableBhoonidhiCollectionId("nisar-l4-soil-moisture", ["NISAR_SSAR-Beta_SoilMoisture"]), "NISAR_SSAR-Beta_SoilMoisture");
});

test("accepts only HTTPS preview assets hosted by Bhoonidhi", () => {
  assert.equal(isAllowedBhoonidhiPreviewUrl("https://bhoonidhi-api.nrsc.gov.in/data/preview/1.png"), true);
  assert.equal(isAllowedBhoonidhiPreviewUrl("https://bhoonidhi.nrsc.gov.in/preview/1.jpg"), true);
  assert.equal(isAllowedBhoonidhiPreviewUrl("http://bhoonidhi-api.nrsc.gov.in/image.png"), false);
  assert.equal(isAllowedBhoonidhiPreviewUrl("https://attacker.example/image.png"), false);
});

test("normalizes a Resourcesat STAC item and selects its image thumbnail", () => {
  const scene = normalizeBhoonidhiScene({
    id: "RESOURCE_2026_12_15",
    collection: "ResourceSat-2A_LISS4-MX70_L2",
    bbox: [76.9, 20.5, 77.0, 20.6],
    properties: {
      datetime: "2026-12-15T05:30:00Z",
      "eo:cloud_cover": 12.5,
    },
    assets: {
      thumbnail: {
        href: "https://bhoonidhi-api.nrsc.gov.in/previews/resource.png",
        type: "image/png",
        roles: ["thumbnail"],
      },
      product: {
        href: "https://bhoonidhi-api.nrsc.gov.in/download?id=1",
        type: "application/zip",
        roles: ["data"],
      },
    },
  });
  assert.ok(scene);
  assert.equal(scene.collection, "ResourceSat-2A_LISS4-MX70_L2");
  assert.equal(scene.previewUrl, "https://bhoonidhi-api.nrsc.gov.in/previews/resource.png");
  assert.equal(scene.cloudCover, 12.5);
  assert.deepEqual(scene.bounds, [76.9, 20.5, 77.0, 20.6]);
});

test("does not treat raw product archives or non-Bhoonidhi URLs as report images", () => {
  const scene = normalizeBhoonidhiScene({
    id: "NISAR_2026_12_15",
    collection: "NISAR_SSAR-Beta_GSLC",
    properties: { datetime: "2026-12-15T05:30:00Z" },
    assets: {
      data: {
        href: "https://bhoonidhi-api.nrsc.gov.in/download?id=2",
        type: "application/zip",
        roles: ["data"],
      },
      thumbnail: {
        href: "https://external.example/preview.jpg",
        type: "image/jpeg",
        roles: ["thumbnail"],
      },
    },
  });
  assert.ok(scene);
  assert.equal(scene.previewUrl, null);
});

test("rejects malformed STAC scenes", () => {
  assert.equal(normalizeBhoonidhiScene(null), null);
  assert.equal(normalizeBhoonidhiScene({ id: "missing-collection" }), null);
});

test("normalizes EOS-04 surface soil-moisture scene with preview metadata", () => {
  const scene = normalizeBhoonidhiScene({
    id: "EOS04_SM_2026_12_15",
    collection: "EOS-04_SAR-MRS_SM",
    properties: { datetime: "2026-12-15T05:30:00Z" },
    assets: {
      thumbnail: {
        href: "https://bhoonidhi-api.nrsc.gov.in/previews/eos04-sm.png",
        type: "image/png",
        roles: ["thumbnail"],
      },
    },
  });
  assert.ok(scene);
  assert.equal(scene.collection, "EOS-04_SAR-MRS_SM");
  assert.equal(scene.previewUrl, "https://bhoonidhi-api.nrsc.gov.in/previews/eos04-sm.png");
});
