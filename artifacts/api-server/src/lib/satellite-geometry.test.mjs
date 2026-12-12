import assert from "node:assert/strict";
import test from "node:test";
import {
  MAX_BOUNDARY_VERTICES,
  normalizeSatelliteGeometry,
  isAllowedSatelliteFarmId,
  serializedMetadataBytes,
} from "./satellite-geometry.ts";

const akolaPolygon = {
  type: "Polygon",
  coordinates: [[
    [77.0, 20.7],
    [77.001, 20.7],
    [77.001, 20.701],
    [77.0, 20.7],
  ]],
};

test("normalizes and closes a valid farm polygon", () => {
  const geometry = normalizeSatelliteGeometry({
    type: "Polygon",
    coordinates: [[
      [77.0000004, 20.7000004],
      [77.001, 20.7],
      [77.001, 20.701],
    ]],
  });

  assert.ok(geometry);
  assert.equal(geometry.type, "Polygon");
  assert.deepEqual(geometry.coordinates[0][0], [77, 20.7]);
  assert.deepEqual(
    geometry.coordinates[0][0],
    geometry.coordinates[0][geometry.coordinates[0].length - 1],
  );
});

test("supports GeoJSON Feature and FeatureCollection with multiple polygons", () => {
  const geometry = normalizeSatelliteGeometry({
    type: "FeatureCollection",
    features: [
      { type: "Feature", properties: {}, geometry: akolaPolygon },
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "Polygon",
          coordinates: [[
            [77.01, 20.7],
            [77.011, 20.7],
            [77.011, 20.701],
            [77.01, 20.7],
          ]],
        },
      },
    ],
  });

  assert.ok(geometry);
  assert.equal(geometry.type, "MultiPolygon");
  assert.equal(geometry.coordinates.length, 2);
});

test("preserves polygon holes and multipolygon geometry", () => {
  const geometry = normalizeSatelliteGeometry({
    type: "MultiPolygon",
    coordinates: [
      [
        [
          [77, 20.7],
          [77.01, 20.7],
          [77.01, 20.71],
          [77, 20.7],
        ],
        [
          [77.002, 20.702],
          [77.003, 20.702],
          [77.003, 20.703],
          [77.002, 20.702],
        ],
      ],
    ],
  });

  assert.ok(geometry);
  assert.equal(geometry.type, "MultiPolygon");
  assert.equal(geometry.coordinates[0].length, 2);
});

test("rejects invalid coordinates and global-size polygons", () => {
  assert.equal(
    normalizeSatelliteGeometry({
      type: "Polygon",
      coordinates: [[
        [77, 20.7],
        [190, 20.7],
        [77, 20.71],
        [77, 20.7],
      ]],
    }),
    null,
  );

  assert.equal(
    normalizeSatelliteGeometry({
      type: "Polygon",
      coordinates: [[
        [0, 0],
        [10, 0],
        [10, 10],
        [0, 0],
      ]],
    }),
    null,
  );
});

test("rejects boundaries above the documented vertex budget", () => {
  const ring = [];
  for (let i = 0; i < MAX_BOUNDARY_VERTICES + 2; i += 1) {
    const angle = (i / (MAX_BOUNDARY_VERTICES + 2)) * Math.PI * 2;
    ring.push([77 + Math.cos(angle) * 0.005, 20.7 + Math.sin(angle) * 0.005]);
  }
  ring.push(ring[0]);

  assert.equal(
    normalizeSatelliteGeometry({ type: "Polygon", coordinates: [ring] }),
    null,
  );
});

test("only known SENSOTECH farm IDs can be stored", () => {
  assert.equal(isAllowedSatelliteFarmId("mauli"), true);
  assert.equal(isAllowedSatelliteFarmId("sarvadnya"), true);
  assert.equal(isAllowedSatelliteFarmId("kranti"), true);
  assert.equal(isAllowedSatelliteFarmId("other-user-farm"), false);
});

test("metadata byte measurement uses UTF-8 bytes", () => {
  assert.equal(serializedMetadataBytes({ name: "Akola" }), Buffer.byteLength('{"name":"Akola"}', "utf8"));
});
