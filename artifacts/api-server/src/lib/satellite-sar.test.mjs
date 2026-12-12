import assert from "node:assert/strict";
import test from "node:test";
import {
  getSentinel1Evalscript,
  isSentinel1Layer,
  SENTINEL1_LAYER_IDS,
} from "./satellite-sar.ts";

function compileEvalscript(layer) {
  const source = getSentinel1Evalscript(layer);
  return new Function(source + "\nreturn { setup, evaluatePixel };")();
}

const sample = {
  VV: 0.05,
  VH: 0.008,
  dataMask: 1,
};

test("registers a unique Sentinel-1 SAR layer catalogue", () => {
  assert.equal(new Set(SENTINEL1_LAYER_IDS).size, SENTINEL1_LAYER_IDS.length);
  assert.equal(SENTINEL1_LAYER_IDS.length, 4);
  for (const layer of SENTINEL1_LAYER_IDS) {
    assert.equal(isSentinel1Layer(layer), true);
  }
  assert.equal(isSentinel1Layer("ndvi"), false);
  assert.equal(isSentinel1Layer(null), false);
});

test("every Sentinel-1 layer requests VV, VH and dataMask with RGBA output", () => {
  for (const layer of SENTINEL1_LAYER_IDS) {
    const { setup } = compileEvalscript(layer);
    const definition = setup();
    assert.deepEqual(definition.input, ["VV", "VH", "dataMask"]);
    assert.equal(definition.output.bands, 4);
    assert.equal(definition.output.sampleType, "UINT8");
  }
});

test("every Sentinel-1 layer renders a finite RGBA pixel", () => {
  for (const layer of SENTINEL1_LAYER_IDS) {
    const { evaluatePixel } = compileEvalscript(layer);
    const pixel = evaluatePixel(sample);
    assert.equal(pixel.length, 4, layer);
    assert.ok(pixel.every(Number.isFinite), layer);
    assert.ok(pixel.every((channel) => channel >= 0 && channel <= 255), layer);
  }
});

test("no-data pixels are transparent", () => {
  for (const layer of SENTINEL1_LAYER_IDS) {
    const { evaluatePixel } = compileEvalscript(layer);
    assert.deepEqual(evaluatePixel({ ...sample, dataMask: 0 }), [0, 0, 0, 0]);
  }
});
