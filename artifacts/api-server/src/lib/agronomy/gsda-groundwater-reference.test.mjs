import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGsdaGroundwaterReference,
  GSDA_GROUNDWATER_SOURCES,
} from "./gsda-groundwater-reference.ts";

test("registers the official GSDA manual monthly dataset without claiming ingestion", () => {
  const source = buildGsdaGroundwaterReference();
  assert.equal(source.registered, true);
  assert.equal(source.ingested, false);
  assert.equal(source.liveTelemetryValidated, false);
  assert.equal(source.manualMonthlyDataset.period, "1970-2025");
  assert.equal(source.manualMonthlyDataset.catalogueLastUpdated, "2026-08-24");
  assert.equal(source.manualMonthlyDataset.ingestionStatus, "metadata-verified-csv-not-ingested");
  assert.match(source.manualMonthlyDataset.datasetUrl, /^https:\/\/nwdp\.nwic\.gov\.in\//);
  assert.match(source.manualMonthlyDataset.resourceUrl, /\.csv$/);
  assert.match(source.notice, /catalogue title says monthly while the linked CSV filename says quarterly/);
});

test("keeps the telemetry catalogue attribution mismatch out of live use", () => {
  const source = buildGsdaGroundwaterReference();
  assert.equal(source.telemetry.status, "excluded-pending-source-attribution");
  assert.match(source.telemetry.notice, /Madhya Pradesh GW/);
  assert.equal(source.liveTelemetryValidated, false);
});

test("labels recharge maps as a separate regional reference and prohibits farm-level inference", () => {
  const source = buildGsdaGroundwaterReference();
  assert.equal(
    source.rechargePriorityMapsUrl,
    "https://gsda.maharashtra.gov.in/en-ground-water-recharge-priority-map/",
  );
  assert.match(source.notice, /not this farm's borewell/);
  assert.match(source.notice, /Never derive irrigation quantities/);
  assert.equal(GSDA_GROUNDWATER_SOURCES.agency, "Groundwater Surveys and Development Agency (GSDA), Government of Maharashtra");
});
