import assert from "node:assert/strict";
import test from "node:test";
import { deflateSync } from "node:zlib";
import {
  getNasaGibsLayer,
  parseLatestGibsLayerDate,
  parseRecentGibsLayerDates,
  isUsableNasaGibsPng,
  isNasaGibsLayer,
  NASA_GIBS_LAYERS,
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
    "gpm-imerg-rainfall-rate",
    "smap-day-soil-moisture",
    "smap-night-soil-moisture",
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
  assert.equal(getNasaGibsLayer("gpm-imerg-rainfall-rate").resolution, "~10–11 km");
  assert.match(getNasaGibsLayer("gpm-imerg-rainfall-rate").limitation, /regional rainfall estimate/);
  assert.equal(getNasaGibsLayer("smap-day-soil-moisture").resolution, "~9 km");
  assert.match(getNasaGibsLayer("smap-day-soil-moisture").limitation, /does not measure root-zone water/);
  assert.equal(getNasaGibsLayer("smap-night-soil-moisture").resolution, "~9 km");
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


function makeRgbaPng(width, height, pixelAt) {
  const rowLength = width * 4 + 1;
  const raw = Buffer.alloc(height * rowLength);
  for (let y = 0; y < height; y += 1) {
    const rowOffset = y * rowLength;
    raw[rowOffset] = 0; // PNG filter: None
    for (let x = 0; x < width; x += 1) {
      const [red, green, blue, alpha] = pixelAt(x, y);
      const pixelOffset = rowOffset + 1 + x * 4;
      raw[pixelOffset] = red;
      raw[pixelOffset + 1] = green;
      raw[pixelOffset + 2] = blue;
      raw[pixelOffset + 3] = alpha;
    }
  }

  const chunk = (name, data) => {
    const result = Buffer.alloc(12 + data.length);
    result.writeUInt32BE(data.length, 0);
    result.write(name, 4, 4, "ascii");
    data.copy(result, 8);
    // The parser intentionally validates structure and pixels, not CRCs.
    result.writeUInt32BE(0, 8 + data.length);
    return result;
  };

  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8;
  header[9] = 6; // RGBA
  header[10] = 0;
  header[11] = 0;
  header[12] = 0;

  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", header),
    chunk("IDAT", deflateSync(raw)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

test("does not let a nested WMS Style Name overwrite the actual layer name", () => {
  const xml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer>
        <Name>MODIS_Terra_NDVI_8Day</Name>
        <Dimension name="time" units="ISO8601"/>
        <Extent name="time" default="2026-12-01" nearestValue="0">2025-02-12/2026-02-08/P1D,2026-02-10/2026-12-01/P1D</Extent>
        <Style><Name>default</Name><Title>default</Title></Style>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.equal(
    parseLatestGibsLayerDate(xml, "MODIS_Terra_NDVI_8Day", "2026-12-18"),
    "2026-12-01",
  );
});

test("returns recent dates newest-first across gaps and composite cadence", () => {
  const dailyXml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer><Name>DAILY_LAYER</Name>
        <Extent name="time">2026-12-01/2026-12-05/P1D,2026-12-08/2026-12-10/P1D</Extent>
        <Style><Name>default</Name></Style>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.deepEqual(
    parseRecentGibsLayerDates(dailyXml, "DAILY_LAYER", "2026-12-10", 6),
    ["2026-12-10", "2026-12-09", "2026-12-08", "2026-12-05", "2026-12-04", "2026-12-03"],
  );

  const compositeXml = `
    <WMT_MS_Capabilities><Capability><Layer>
      <Layer><Name>COMPOSITE_LAYER</Name>
        <Extent name="time">2026-12-01/2026-12-17/P8D</Extent>
        <Style><Name>default</Name></Style>
      </Layer>
    </Layer></Capability></WMT_MS_Capabilities>`;
  assert.deepEqual(
    parseRecentGibsLayerDates(compositeXml, "COMPOSITE_LAYER", "2026-12-18", 3),
    ["2026-12-17", "2026-12-09", "2026-12-01"],
  );
});

test("rejects fully transparent or fully black NASA images", () => {
  const transparent = makeRgbaPng(32, 32, () => [0, 0, 0, 0]);
  const black = makeRgbaPng(32, 32, () => [0, 0, 0, 255]);
  assert.equal(isUsableNasaGibsPng(transparent), false);
  assert.equal(isUsableNasaGibsPng(black), false);
  assert.equal(isUsableNasaGibsPng(Buffer.from("not a png")), false);
});

test("accepts NASA PNG imagery with visible non-black pixels", () => {
  const image = makeRgbaPng(32, 32, (x, y) =>
    (x + y) % 2 === 0 ? [34, 120, 64, 255] : [120, 95, 70, 255],
  );
  assert.equal(isUsableNasaGibsPng(image), true);
});
