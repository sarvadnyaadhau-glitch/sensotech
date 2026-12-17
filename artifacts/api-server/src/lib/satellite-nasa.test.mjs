import assert from "node:assert/strict";
import test from "node:test";
import {
  getNasaGibsLayer,
  parseLatestGibsLayerDate,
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



test("parses the newest published daily NASA layer date", () => {
  const xml = `
    <WMT_MS_Capabilities>
      <Capability><Layer>
        <Layer>
          <Name>MODIS_Terra_CorrectedReflectance_TrueColor</Name>
          <Dimension name="time" units="ISO8601"/>
          <Extent name="time" default="2026-12-16" nearestValue="1">2020-01-01/2026-12-16/P1D</Extent>
        </Layer>
      </Layer></Capability>
    </WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(xml, "MODIS_Terra_CorrectedReflectance_TrueColor", "2026-12-17"),
    "2026-12-16",
  );
});

test("finds the newest date at or before the requested upper limit", () => {
  const xml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer>
        <Name>VIIRS_SNPP_CorrectedReflectance_TrueColor</Name>
        <Extent name="time" default="2026-12-16">2020-01-01/2026-12-16/P1D</Extent>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(xml, "VIIRS_SNPP_CorrectedReflectance_TrueColor", "2026-12-14"),
    "2026-12-14",
  );
});

test("respects 8-day and monthly NASA product cadences", () => {
  const eightDayXml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer><Name>MODIS_Terra_NDVI_8Day</Name>
        <Extent name="time">2026-12-01/2026-12-17/P8D</Extent>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(eightDayXml, "MODIS_Terra_NDVI_8Day", "2026-12-15"),
    "2026-12-09",
  );

  const monthlyXml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer><Name>Monthly_Test_Layer</Name>
        <Extent name="time">2026-01-01/2026-12-01/P1M</Extent>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(monthlyXml, "Monthly_Test_Layer", "2026-11-12"),
    "2026-11-01",
  );
});

test("inherits a parent time extent but matches the requested layer exactly", () => {
  const xml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Extent name="time" default="2026-12-16">2024-01-01/2026-12-16/P1D</Extent>
      <Layer><Name>OTHER_LAYER</Name></Layer>
      <Layer><Name>HLS_L30_Nadir_BRDF_Adjusted_Reflectance</Name></Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(xml, "HLS_L30_Nadir_BRDF_Adjusted_Reflectance", "2026-12-17"),
    "2026-12-16",
  );
  assert.equal(
    parseLatestGibsLayerDate(xml, "NOT_A_LAYER", "2026-12-17"),
    null,
  );
});

test("returns no available date when the selected upper limit predates a layer", () => {
  const xml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer><Name>FUTURE_LAYER</Name>
        <Extent name="time">2026-12-15/2026-12-17/P1D</Extent>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(parseLatestGibsLayerDate(xml, "FUTURE_LAYER", "2026-12-14"), null);
});
