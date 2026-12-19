import assert from "node:assert/strict";
import test from "node:test";
import { buildCameraScanContext } from "./camera-ai-context.ts";

const now = Date.parse("2026-12-19T08:00:00.000Z");

function scan(id, farmId, generatedAt, summary) {
  return {
    id,
    farmId,
    farmName: "Test farm",
    cropType: "Cotton",
    cropStage: "flowering",
    generatedAt,
    imageCount: 2,
    diagnosis: {
      summary,
      cropAssessment: "",
      possibleIssues: [{
        name: "Possible leaf spot",
        likelihood: "possible",
        confidence: "medium",
        visibleSigns: "small brown spots",
        whatToCheck: "inspect lower leaf surface",
      }],
      severity: "moderate",
      nextSteps: ["Check nearby plants"],
    },
  };
}

test("uses the newest recent scan belonging to the exact selected farm", () => {
  const context = buildCameraScanContext([
    scan("older", "mauli", "2026-12-17T08:00:00.000Z", "Older scan"),
    scan("other-farm", "kranti", "2026-12-19T07:50:00.000Z", "Other farm scan"),
    scan("newest", "mauli", "2026-12-19T07:30:00.000Z", "Newest image summary"),
  ], "mauli", now);

  assert.match(context, /Newest image summary/);
  assert.doesNotMatch(context, /Older scan/);
  assert.doesNotMatch(context, /Other farm scan/);
  assert.match(context, /not confirmed diagnosis/i);
  assert.match(context, /inspect lower leaf surface/);
});

test("ignores stale reports and timestamps too far in the future", () => {
  const context = buildCameraScanContext([
    scan("stale", "mauli", "2026-12-01T08:00:00.000Z", "Stale report"),
    scan("future", "mauli", "2026-12-19T09:00:00.000Z", "Future report"),
  ], "mauli", now);

  assert.match(context, /No recent Camera AI scan/);
  assert.doesNotMatch(context, /Stale report|Future report/);
});

test("ignores malformed records and safely bounds diagnosis text", () => {
  const context = buildCameraScanContext([
    null,
    { farmId: "mauli", generatedAt: "not-a-date", diagnosis: {} },
    scan("valid", "mauli", "2026-12-19T07:30:00.000Z", "A".repeat(1200)),
  ], "mauli", now);

  assert.ok(context.length < 1800);
  assert.match(context, /Latest saved SENSOTECH Camera AI image report/);
  assert.doesNotMatch(context, /A{501}/);
});

test("does not leak a report when no farm is selected", () => {
  assert.match(buildCameraScanContext([scan("a", "mauli", "2026-12-19T07:30:00.000Z", "private")], "", now), /No recent Camera AI scan/);
});
