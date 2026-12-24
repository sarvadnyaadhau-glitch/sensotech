import assert from "node:assert/strict";
import test from "node:test";
import {
  SATELLITE_PEST_WATCH_LAYER_IDS,
  buildSatellitePestWatchWindows,
  getCompletePestWatchPairs,
} from "./satellite-pest-watch.ts";

test("builds adjacent non-overlapping 15-day baseline and recent windows for a 30-day range", () => {
  const windows = buildSatellitePestWatchWindows("2026-11-21", "2026-12-20");
  assert.deepEqual(windows, [
    {
      id: "baseline",
      label: "Earlier baseline composite",
      from: "2026-11-21",
      to: "2026-12-05",
    },
    {
      id: "recent",
      label: "Recent composite",
      from: "2026-12-06",
      to: "2026-12-20",
    },
  ]);
});

test("uses the same targeted optical and radar layers in both windows", () => {
  assert.deepEqual(SATELLITE_PEST_WATCH_LAYER_IDS, [
    "true-color",
    "ndvi",
    "ndre",
    "ndmi",
    "vh-backscatter",
  ]);
});

test("rejects image comparison ranges shorter than 14 days or longer than 60 days", () => {
  assert.throws(
    () => buildSatellitePestWatchWindows("2026-12-01", "2026-12-13"),
    /SATELLITE_PEST_WATCH_RANGE_MUST_BE_14_TO_60_DAYS/,
  );
  assert.throws(
    () => buildSatellitePestWatchWindows("2026-10-01", "2026-12-20"),
    /SATELLITE_PEST_WATCH_RANGE_MUST_BE_14_TO_60_DAYS/,
  );
});

test("rejects invalid dates and reversed ranges", () => {
  assert.throws(
    () => buildSatellitePestWatchWindows("2026-02-30", "2026-03-20"),
    /SATELLITE_PEST_WATCH_INVALID_DATE/,
  );
  assert.throws(
    () => buildSatellitePestWatchWindows("2026-12-20", "2026-12-01"),
    /SATELLITE_PEST_WATCH_INVALID_RANGE/,
  );
});


test("counts only matching baseline and recent layers, ignoring duplicates and unrelated IDs", () => {
  assert.deepEqual(getCompletePestWatchPairs([
    "baseline-ndvi", "recent-ndvi", "recent-ndvi", "baseline-ndre",
    "recent-ndmi", "baseline-vh-backscatter", "recent-vh-backscatter", "unknown",
  ]), ["ndvi", "vh-backscatter"]);
  assert.deepEqual(getCompletePestWatchPairs(["baseline-ndvi", "recent-ndre"]), []);
  assert.deepEqual(getCompletePestWatchPairs([]), []);
});
