import assert from "node:assert/strict";
import test from "node:test";
import {
  buildSpaceEyeRunPayload,
  isSpaceEyeRunId,
  SPACE_EYE_WORKFLOW,
  summarizeSpaceEyeRun,
} from "./satellite-spaceeye.ts";

const geometry = {
  type: "Polygon",
  coordinates: [
    [
      [77.0, 20.7],
      [77.01, 20.7],
      [77.01, 20.71],
      [77.0, 20.71],
      [77.0, 20.7],
    ],
  ],
} as const;

test("builds a FarmVibes SpaceEye run from a farm boundary and date window", () => {
  const payload = buildSpaceEyeRunPayload(
    geometry as never,
    "2026-11-01",
    "2026-11-14",
    "Mauli Farm",
  );
  assert.equal(payload.workflow, SPACE_EYE_WORKFLOW);
  assert.equal(payload.parameters, null);
  assert.equal(payload.user_input.start_date, "2026-11-01T00:00:00Z");
  assert.equal(payload.user_input.end_date, "2026-11-14T23:59:59Z");
  assert.equal(payload.user_input.geojson.type, "FeatureCollection");
  assert.equal(payload.user_input.geojson.features.length, 1);
  assert.deepEqual(payload.user_input.geojson.features[0].geometry, geometry);
  assert.match(payload.name, /Mauli Farm/);
});

test("accepts UUID run ids and rejects unsafe path values", () => {
  assert.equal(
    isSpaceEyeRunId("7b95932f-2428-4036-b4cc-14ef832bf8c2"),
    true,
  );
  assert.equal(isSpaceEyeRunId("../../workflows"), false);
  assert.equal(isSpaceEyeRunId("not-a-run-id"), false);
  assert.equal(isSpaceEyeRunId(null), false);
});

test("normalizes FarmVibes run metadata without exposing local asset paths", () => {
  const summary = summarizeSpaceEyeRun({
    id: "7b95932f-2428-4036-b4cc-14ef832bf8c2",
    status: "done",
    name: "SENSOTECH SpaceEye",
    workflow: SPACE_EYE_WORKFLOW,
    output: { raster: [{ assets: [{ path_or_url: "file:///private/path/result.tif" }] }] },
  });
  assert.ok(summary);
  assert.equal(summary.status, "done");
  assert.equal(summary.hasOutput, true);
  assert.deepEqual(summary.outputSinks, ["raster"]);
  assert.equal(JSON.stringify(summary).includes("private/path"), false);
});

test("ignores malformed workflow run responses", () => {
  assert.equal(summarizeSpaceEyeRun({ id: "invalid", status: "done" }), null);
  assert.equal(summarizeSpaceEyeRun(null), null);
});
