import assert from "node:assert/strict";
import test from "node:test";
import {
  getSatelliteEvalscript,
  isSatelliteLayer,
  SATELLITE_LAYER_IDS,
} from "./satellite-indices.ts";

const sample = {
  B02: 0.07,
  B03: 0.15,
  B04: 0.18,
  B05: 0.27,
  B06: 0.35,
  B07: 0.42,
  B08: 0.58,
  B8A: 0.55,
  B11: 0.3,
  B12: 0.22,
  SCL: 4,
};

function compileEvalscript(layer) {
  const source = getSatelliteEvalscript(layer);
  return new Function(source + "\nreturn { setup, evaluatePixel };")();
}

test("registers a unique catalogue of all supported Sentinel-2 layers", () => {
  assert.equal(new Set(SATELLITE_LAYER_IDS).size, SATELLITE_LAYER_IDS.length);
  assert.ok(SATELLITE_LAYER_IDS.length >= 30);
  for (const layer of SATELLITE_LAYER_IDS) {
    assert.equal(isSatelliteLayer(layer), true);
  }
  assert.equal(isSatelliteLayer("not-a-layer"), false);
  assert.equal(isSatelliteLayer(null), false);
});

test("every layer compiles to one Sentinel-2 input and a four-band PNG output", () => {
  for (const layer of SATELLITE_LAYER_IDS) {
    const { setup } = compileEvalscript(layer);
    const definition = setup();
    assert.ok(Array.isArray(definition.input), layer);
    assert.ok(definition.input.includes("SCL"), layer);
    assert.equal(definition.output.bands, 4, layer);
  }
});

test("every index produces a valid RGBA pixel for valid reflectance samples", () => {
  for (const layer of SATELLITE_LAYER_IDS) {
    const { evaluatePixel } = compileEvalscript(layer);
    const pixel = evaluatePixel(sample);
    assert.equal(pixel.length, 4, layer);
    assert.ok(pixel.every(Number.isFinite), layer);
    assert.ok(pixel.every((channel) => channel >= 0 && channel <= 255), layer);
  }
});

test("cloud and shadow classes are transparent, while NDSI can retain snow pixels", () => {
  const cloudySample = { ...sample, SCL: 9 };
  const ndvi = compileEvalscript("ndvi").evaluatePixel(cloudySample);
  assert.deepEqual(ndvi, [0, 0, 0, 0]);

  const snowSample = { ...sample, SCL: 11 };
  const ndviSnow = compileEvalscript("ndvi").evaluatePixel(snowSample);
  const ndsiSnow = compileEvalscript("ndsi").evaluatePixel(snowSample);
  assert.deepEqual(ndviSnow, [0, 0, 0, 0]);
  assert.equal(ndsiSnow[3], 255);
});
