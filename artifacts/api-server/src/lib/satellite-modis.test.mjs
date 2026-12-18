import assert from "node:assert/strict";
import test from "node:test";
import {
  buildModisTaskRequest,
  getModisFarmSamplePoint,
  sanitizeAppEearsResponsePreview,
  isGoodModisThermalQa,
  isGoodModisPixelReliability,
  parseModisCsvFiles,
  scaleModisLandSurfaceTemperature,
  scaleModisVegetationIndex,
} from "./satellite-modis.ts";

const polygon = {
  type: "Polygon",
  coordinates: [[
    [77.0, 20.7],
    [77.02, 20.7],
    [77.02, 20.72],
    [77.0, 20.72],
    [77.0, 20.7],
  ]],
};

test("chooses a deterministic sample point inside the largest saved farm polygon", () => {
  const point = getModisFarmSamplePoint(polygon);
  assert.ok(point);
  assert.ok(point.longitude > 77 && point.longitude < 77.02);
  assert.ok(point.latitude > 20.7 && point.latitude < 20.72);
  assert.deepEqual(point, getModisFarmSamplePoint(polygon));
});

test("uses an interior point that does not fall into a polygon hole", () => {
  const withHole = {
    type: "Polygon",
    coordinates: [
      [[77, 20.7], [77.04, 20.7], [77.04, 20.74], [77, 20.74], [77, 20.7]],
      [[77.01, 20.71], [77.03, 20.71], [77.03, 20.73], [77.01, 20.73], [77.01, 20.71]],
    ],
  };
  const point = getModisFarmSamplePoint(withHole);
  assert.ok(point);
  assert.ok(
    point.longitude < 77.01 ||
    point.longitude > 77.03 ||
    point.latitude < 20.71 ||
    point.latitude > 20.73,
  );
});

test("selects the largest polygon when a farm boundary contains multiple parcels", () => {
  const multi = {
    type: "MultiPolygon",
    coordinates: [
      [[[77, 20.7], [77.001, 20.7], [77.001, 20.701], [77, 20.701], [77, 20.7]]],
      [[[77.01, 20.71], [77.03, 20.71], [77.03, 20.73], [77.01, 20.73], [77.01, 20.71]]],
    ],
  };
  const point = getModisFarmSamplePoint(multi);
  assert.ok(point);
  assert.ok(point.longitude > 77.01 && point.longitude < 77.03);
});

test("builds one NASA AppEEARS point task for Terra/Aqua vegetation and day/night thermal products", () => {
  const task = buildModisTaskRequest("mauli", "2026-01-01", "2026-02-01", {
    latitude: 20.71,
    longitude: 77.01,
  });
  assert.equal(task.task_type, "point");
  assert.equal(task.task_name, "SENSOTECH-MODIS-mauli-20260201");
  const params = task.params;
  assert.deepEqual(params.dates, [{ startDate: "01-01-2026", endDate: "02-01-2026" }]);
  assert.deepEqual(
    new Set(params.layers.map((layer) => layer.product)),
    new Set(["MOD13Q1.061", "MYD13Q1.061", "MOD11A1.061", "MYD11A1.061"]),
  );
  assert.ok(params.layers.some((layer) => layer.layer === "_250m_16_days_NDVI"));
  assert.ok(params.layers.some((layer) => layer.layer === "_250m_16_days_EVI"));
  assert.ok(params.layers.some((layer) => layer.product === "MOD13Q1.061" && layer.layer === "_250m_16_days_pixel_reliability"));
  assert.ok(params.layers.some((layer) => layer.product === "MYD13Q1.061" && layer.layer === "_250m_16_days_pixel_reliability"));
  assert.ok(params.layers.every((layer) => layer.layer !== "SummaryQA"));
  assert.ok(params.layers.some((layer) => layer.layer === "LST_Day_1km"));
  assert.ok(params.layers.some((layer) => layer.layer === "LST_Night_1km"));
  assert.ok(params.layers.some((layer) => layer.layer === "QC_Day"));
  assert.ok(params.layers.some((layer) => layer.layer === "QC_Night"));
  assert.deepEqual(params.coordinates, [{
    id: "farm-centre",
    category: "mauli",
    latitude: 20.71,
    longitude: 77.01,
  }]);
});

test("applies MODIS vegetation and thermal scale factors and rejects fill values", () => {
  assert.equal(scaleModisVegetationIndex(6500), 0.65);
  assert.equal(scaleModisVegetationIndex(0.65), 0.65);
  assert.equal(scaleModisVegetationIndex(-3000), null);
  assert.equal(scaleModisVegetationIndex(11000), null);
  assert.equal(scaleModisLandSurfaceTemperature(15000), 26.85);
  assert.equal(scaleModisLandSurfaceTemperature(300), 26.85);
  assert.equal(scaleModisLandSurfaceTemperature(0), null);
  assert.equal(scaleModisLandSurfaceTemperature(65535), null);
});

test("keeps only good pixel-reliability vegetation observations and valid thermal QA observations", () => {
  assert.equal(isGoodModisPixelReliability(0), true);
  assert.equal(isGoodModisPixelReliability(1), false);
  assert.equal(isGoodModisPixelReliability(2), false);
  assert.equal(isGoodModisPixelReliability(3), false);
  assert.equal(isGoodModisPixelReliability(-1), false);
  assert.equal(isGoodModisPixelReliability(null), false);
  assert.equal(isGoodModisThermalQa(0), true);
  assert.equal(isGoodModisThermalQa(16), true);
  assert.equal(isGoodModisThermalQa(64), true);
  assert.equal(isGoodModisThermalQa(1), false);
  assert.equal(isGoodModisThermalQa(2), false);
  assert.equal(isGoodModisThermalQa(null), false);
});

test("parses Terra and Aqua vegetation samples with QA filtering and scaled NDVI/EVI", () => {
  const files = [
    {
      fileName: "Point-mauli-MOD13Q1-061-results.csv",
      content: [
        "Date,MOD13Q1_061__250m_16_days_NDVI,MOD13Q1_061__250m_16_days_EVI,MOD13Q1_061__250m_16_days_pixel_reliability",
        "2026-01-01,6500,4200,0",
        "2026-01-17,7000,4500,1",
      ].join("\n"),
    },
    {
      fileName: "Point-mauli-MYD13Q1-061-results.csv",
      content: [
        "Date,MYD13Q1_061__250m_16_days_NDVI,MYD13Q1_061__250m_16_days_EVI,MYD13Q1_061__250m_16_days_pixel_reliability",
        "2026-01-09,6000,4000,0",
      ].join("\n"),
    },
  ];
  const result = parseModisCsvFiles(files, "2026-01-01", "2026-01-31", {
    latitude: 20.71,
    longitude: 77.01,
  });

  assert.equal(result.vegetation.length, 3);
  assert.deepEqual(result.vegetation[0], {
    date: "2026-01-01",
    terraNdvi: 0.65,
    terraEvi: 0.42,
    aquaNdvi: null,
    aquaEvi: null,
  });
  assert.deepEqual(result.vegetation[1], {
    date: "2026-01-09",
    terraNdvi: null,
    terraEvi: null,
    aquaNdvi: 0.6,
    aquaEvi: 0.4,
  });
  assert.deepEqual(result.vegetation[2], {
    date: "2026-01-17",
    terraNdvi: null,
    terraEvi: null,
    aquaNdvi: null,
    aquaEvi: null,
  });
  assert.equal(result.quality.terraVegetationAccepted, 1);
  assert.equal(result.quality.terraVegetationRejected, 1);
  assert.equal(result.quality.aquaVegetationAccepted, 1);
  assert.equal(result.quality.aquaVegetationRejected, 0);
});

test("parses Terra and Aqua daytime/nighttime LST in Celsius only when QA is acceptable", () => {
  const files = [
    {
      fileName: "Point-mauli-MOD11A1-061-results.csv",
      content: [
        "Date,MOD11A1_061_LST_Day_1km,MOD11A1_061_LST_Night_1km,MOD11A1_061_QC_Day,MOD11A1_061_QC_Night",
        "2026-01-01,15000,14000,0,0",
        "2026-01-02,15100,14100,2,0",
      ].join("\n"),
    },
    {
      fileName: "Point-mauli-MYD11A1-061-results.csv",
      content: [
        "Date,MYD11A1_061_LST_Day_1km,MYD11A1_061_LST_Night_1km,MYD11A1_061_QC_Day,MYD11A1_061_QC_Night",
        "2026-01-01,15200,14200,0,0",
      ].join("\n"),
    },
  ];
  const result = parseModisCsvFiles(files, "2026-01-01", "2026-01-31", {
    latitude: 20.71,
    longitude: 77.01,
  });
  assert.equal(result.thermal.length, 2);
  assert.deepEqual(result.thermal[0], {
    date: "2026-01-01",
    terraDayCelsius: 26.85,
    terraNightCelsius: 6.85,
    aquaDayCelsius: 30.85,
    aquaNightCelsius: 10.85,
  });
  assert.equal(result.thermal[1].terraDayCelsius, null);
  assert.equal(result.thermal[1].terraNightCelsius, 8.85);
  assert.equal(result.quality.terraThermalDayAccepted, 1);
  assert.equal(result.quality.terraThermalNightAccepted, 2);
  assert.equal(result.quality.aquaThermalDayAccepted, 1);
  assert.equal(result.quality.aquaThermalNightAccepted, 1);
});

test("explicitly reports coarse pixel and one-point sampling limits", () => {
  const result = parseModisCsvFiles([], "2026-01-01", "2026-01-31", {
    latitude: 20.71,
    longitude: 77.01,
  });
  assert.match(result.limitations.join(" "), /single MODIS sample pixel/);
  assert.match(result.limitations.join(" "), /6\.25 hectares/);
  assert.match(result.limitations.join(" "), /100 hectares/);
  assert.match(result.limitations.join(" "), /quality/);
});


test("sanitizes NASA task rejection details before they are written to logs", () => {
  const preview = sanitizeAppEearsResponsePreview(
    JSON.stringify({
      message: "Invalid task request",
      access_token: "earthdata-access-secret",
      password: "earthdata-password-secret",
      token: "bearer-secret",
      authorization: "Bearer authorization-secret",
    }),
  );

  assert.match(preview, /Invalid task request/);
  assert.doesNotMatch(
    preview,
    /earthdata-access-secret|earthdata-password-secret|bearer-secret|authorization-secret/,
  );
  assert.match(preview, /REDACTED/);
});

test("caps sanitized NASA task rejection details to a bounded preview", () => {
  const preview = sanitizeAppEearsResponsePreview("NASA validation error ".repeat(200));
  assert.equal(preview.length, 1200);
});
