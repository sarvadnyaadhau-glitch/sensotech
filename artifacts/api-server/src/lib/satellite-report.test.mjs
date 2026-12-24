import test from "node:test";
import assert from "node:assert/strict";
import { getSatelliteReportLayerCatalog } from "./satellite-report.ts";

test("satellite field report catalog includes every supported image layer", () => {
  const layers = getSatelliteReportLayerCatalog();
  assert.equal(layers.length, 54);
  assert.equal(new Set(layers.map((layer) => layer.id)).size, 54);
  assert.equal(layers.filter((layer) => layer.mode === "sentinel-2").length, 34);
  assert.equal(layers.filter((layer) => layer.mode === "sentinel-1").length, 4);
  assert.equal(layers.filter((layer) => layer.mode === "nasa-gibs").length, 5);
  assert.equal(layers.filter((layer) => layer.mode === "nasa-hls").length, 2);
  assert.equal(layers.filter((layer) => layer.mode === "bhoonidhi").length, 8);
  assert.ok(layers.some((layer) => layer.id === "bhoonidhi-nisar-l4-soil-moisture"));
  assert.ok(layers.some((layer) => layer.id === "nasa-hls-landsat-8-9-hls-l30" && layer.layerId === "landsat-8-9-hls-l30"));
  assert.ok(layers.some((layer) => layer.id === "nasa-hls-hls-s30" && layer.layerId === "hls-s30"));
  assert.ok(layers.some((layer) => layer.id === "bhoonidhi-resourcesat-liss4"));
  assert.ok(layers.some((layer) => layer.id === "bhoonidhi-eos04-surface-soil-moisture"));
  assert.equal(layers.filter((layer) => layer.mode === "ecostress").length, 1);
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
