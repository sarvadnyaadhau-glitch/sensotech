import assert from "node:assert/strict";
import test from "node:test";
import {
  getNasaGibsLayer,
  getNasaGibsRequestDate,
  isNasaGibsLayer,
  NASA_GIBS_LAYERS,
  NASA_GIBS_RECENT_DATA_LAG_DAYS,
} from "./satellite-nasa.ts";

test("registers unique public NASA GIBS layers", () => {
  const ids = NASA_GIBS_LAYERS.map((layer) => layer.id);
  assert.equal(new Set(ids).size, ids.length);
  assert.deepEqual(ids, [
    "modis-terra-true-color",
    "modis-aqua-true-color",
    "viirs-snpp-true-color",
    "landsat-8-9-hls-l30",
    "modis-terra-ndvi-8day",
    "modis-terra-land-surface-temp",
  ]);
  for (const id of ids) assert.equal(isNasaGibsLayer(id), true);
  assert.equal(isNasaGibsLayer("sentinel-2"), false);
  assert.equal(isNasaGibsLayer("ecostress-iss-thermal"), false);
  assert.equal(isNasaGibsLayer(null), false);
});

test("NASA GIBS layer metadata states native resolution and scale limits", () => {
  for (const layer of NASA_GIBS_LAYERS) {
    assert.ok(layer.layerId.length > 0);
    assert.ok(layer.resolution.length > 0);
    assert.ok(layer.limitation.length > 30);
    assert.ok(layer.format === "image/png" || layer.format === "image/jpeg");
  }
  assert.match(getNasaGibsLayer("modis-terra-land-surface-temp").limitation, /100 hectares/);
  assert.equal(getNasaGibsLayer("landsat-8-9-hls-l30").resolution, "30 m");
  assert.match(getNasaGibsLayer("landsat-8-9-hls-l30").limitation, /4–5 pixels/);
});


test("NASA GIBS recent dates are shifted back by the processing safety lag", () => {
  const now = new Date("2026-12-17T10:30:00.000Z");
  assert.equal(NASA_GIBS_RECENT_DATA_LAG_DAYS, 5);
  assert.equal(getNasaGibsRequestDate("2026-12-17", now), "2026-12-12");
  assert.equal(getNasaGibsRequestDate("2026-12-14", now), "2026-12-12");
});

test("NASA GIBS preserves older dates selected by the user", () => {
  const now = new Date("2026-12-17T10:30:00.000Z");
  assert.equal(getNasaGibsRequestDate("2026-12-11", now), "2026-12-11");
  assert.equal(getNasaGibsRequestDate("2026-11-30", now), "2026-11-30");
});

test("NASA GIBS processing lag is calculated from the UTC calendar date", () => {
  const now = new Date("2026-01-02T23:55:00.000Z");
  assert.equal(getNasaGibsRequestDate("2026-01-02", now), "2025-12-28");
});
