import assert from "node:assert/strict";
import test from "node:test";
import {
  NASA_HLS_LAYERS,
  getNasaHlsLayer,
  isNasaHlsLayer,
  normalizeNasaHlsScene,
} from "./satellite-hls.ts";

test("registers the NASA HLS L30 and S30 v2.0 collections", () => {
  assert.deepEqual(
    NASA_HLS_LAYERS.map((layer) => [layer.id, layer.collection, layer.resolution]),
    [
      ["landsat-8-9-hls-l30", "HLSL30_2.0", "30 m"],
      ["hls-s30", "HLSS30_2.0", "30 m"],
    ],
  );
  assert.equal(isNasaHlsLayer("landsat-8-9-hls-l30"), true);
  assert.equal(isNasaHlsLayer("hls-s30"), true);
  assert.equal(isNasaHlsLayer("sentinel-2"), false);
  assert.equal(isNasaHlsLayer(null), false);
  assert.equal(getNasaHlsLayer("hls-s30").gibsLayer, "hls-s30");
});

test("normalizes a CMR-STAC HLS L30 granule and preserves acquisition metadata", () => {
  const scene = normalizeNasaHlsScene({
    id: "HLSL30_T43QHA_2026352T050719_v2.0",
    collection: "HLSL30_2.0",
    properties: {
      datetime: "2026-12-18T05:07:19.000Z",
      "eo:cloud_cover": 18.75,
    },
  });
  assert.deepEqual(scene, {
    id: "HLSL30_T43QHA_2026352T050719_v2.0",
    collection: "HLSL30_2.0",
    product: "landsat-8-9-hls-l30",
    acquiredAt: "2026-12-18T05:07:19.000Z",
    cloudCover: 18.75,
  });
});

test("normalizes S30 and clamps cloud cover metadata to a valid percentage", () => {
  const scene = normalizeNasaHlsScene({
    id: "HLSS30_T43QHA_2026352T050719_v2.0",
    collection: "HLSS30_2.0",
    properties: {
      datetime: "2026-12-18T05:07:19Z",
      cloud_cover: 101,
    },
  });
  assert.ok(scene);
  assert.equal(scene.product, "hls-s30");
  assert.equal(scene.cloudCover, 100);
});

test("rejects unknown collections, missing dates and malformed CMR records", () => {
  assert.equal(normalizeNasaHlsScene(null), null);
  assert.equal(normalizeNasaHlsScene({ id: "missing" }), null);
  assert.equal(normalizeNasaHlsScene({
    id: "unknown",
    collection: "UNKNOWN_2.0",
    properties: { datetime: "2026-12-18T00:00:00Z" },
  }), null);
  assert.equal(normalizeNasaHlsScene({
    id: "bad-date",
    collection: "HLSL30_2.0",
    properties: { datetime: "not-a-date" },
  }), null);
});
