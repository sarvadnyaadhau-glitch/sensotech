import test from "node:test";
import assert from "node:assert/strict";
import { getSatelliteReportLayerCatalog } from "./satellite-report.ts";

test("satellite field report catalog includes every supported image layer", () => {
  const layers = getSatelliteReportLayerCatalog();
  assert.equal(layers.length, 55);
  assert.equal(new Set(layers.map((layer) => layer.id)).size, 45);
  assert.equal(layers.filter((layer) => layer.mode === "sentinel-2").length, 34);
  assert.equal(layers.filter((layer) => layer.mode === "sentinel-1").length, 4);
  assert.equal(layers.filter((layer) => layer.mode === "nasa-gibs").length, 9);
  assert.equal(layers.filter((layer) => layer.mode === "bhoonidhi").length, 7);
  assert.equal(layers.filter((layer) => layer.mode === "ecostress").length, 1);
  assert.ok(layers.filter((layer) => layer.mode === "bhoonidhi").every((layer) => !!layer.collection));
});

test("every catalogue entry has image context needed by the AI report", () => {
  for (const layer of getSatelliteReportLayerCatalog()) {
    assert.ok(layer.id);
    assert.ok(layer.label);
    assert.ok(layer.source);
    assert.ok(layer.resolution);
    assert.ok(layer.meaning);
    assert.ok(layer.limitation);
  }
});
