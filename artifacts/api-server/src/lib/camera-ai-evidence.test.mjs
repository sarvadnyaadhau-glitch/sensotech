import assert from "node:assert/strict";
import test from "node:test";
import { buildCameraCropProtectionContext } from "./camera-ai-evidence.ts";

function cropsap(overrides = {}) {
  return {
    available: true,
    sourceUrl: "https://cropsap.maharashtra.gov.in/?district=akola",
    retrievedAt: "2026-12-19T08:00:00.000Z",
    district: { id: "1", name: "Akola" },
    crop: { id: "2", name: "Soybean" },
    totalAdvisories: 1,
    advisories: [{
      id: "a1",
      advisoryDate: "2026-12-15",
      crop: "Soybean",
      pest: "Defoliator",
      incidenceStatus: "ETL",
      district: "Akola",
      taluka: "Akola",
      village: "Example",
    }],
    promptContext: "CROPSAP prompt",
    notice: "Village survey records only.",
    staleRecordsExcluded: 0,
    ...overrides,
  };
}

function ipm(overrides = {}) {
  return {
    available: true,
    sourceUrl: "https://www.nriipm.res.in/ipmmodules.aspx",
    principlesSourceUrl: "https://icar.org.in/en/integrated-pest-management-sustainable-approach-responsible-pest-management",
    retrievedAt: "2026-12-19T08:00:00.000Z",
    localModules: [{
      id: "local-cotton",
      title: "Cotton IPM",
      crop: "Cotton",
      studyLocation: "Akola, Maharashtra",
      studyPeriod: "2020-2024",
      matchType: "local-validation",
      applicability: "Named local validation only.",
      sourceLabel: "ICAR-NRIIPM",
      sourceUrl: "https://example.org/local",
      farmerGuidance: "Scout the field and conserve beneficial insects.",
    }],
    regionalReferences: [{
      id: "regional-cotton",
      title: "Cotton module",
      crop: "Cotton",
      studyLocation: "Other state",
      studyPeriod: "2020-2024",
      matchType: "regional-reference",
      applicability: "Not local.",
      sourceLabel: "ICAR-NRIIPM",
      sourceUrl: "https://example.org/regional",
      farmerGuidance: "Do not transfer practices.",
    }],
    generalGuides: [],
    promptContext: "IPM prompt",
    notice: "IPM scope note.",
    ...overrides,
  };
}

test("shows only matching crop and district CROPSAP records and local PDKV references", () => {
  const result = buildCameraCropProtectionContext({
    crop: "soyabean",
    location: "Akola, Maharashtra, India",
    cropsap: cropsap(),
    ipm: ipm(),
    now: new Date("2026-12-19T08:00:00.000Z"),
  });

  assert.equal(result.evidence.cropsap.available, true);
  assert.equal(result.evidence.cropsap.advisories.length, 1);
  assert.equal(result.evidence.cropsap.advisories[0].pest, "Defoliator");
  assert.equal(result.evidence.universityReferences.length, 3);
  assert.match(result.promptContext, /not the user's plot/i);
  assert.match(result.promptContext, /PDKV Akola/);
  assert.match(result.promptContext, /Never output pesticide/i);
});

test("does not leak CROPSAP observations for a different crop", () => {
  const result = buildCameraCropProtectionContext({
    crop: "Cotton",
    location: "Akola, Maharashtra, India",
    cropsap: cropsap(),
    ipm: ipm(),
  });

  assert.equal(result.evidence.cropsap.available, false);
  assert.equal(result.evidence.cropsap.advisories.length, 0);
  assert.match(result.evidence.cropsap.notice, /exact CROPSAP crop filter match/i);
});

test("does not show a CROPSAP district record that conflicts with the farm location", () => {
  const result = buildCameraCropProtectionContext({
    crop: "Soybean",
    location: "Washim, Maharashtra, India",
    cropsap: cropsap(),
    ipm: ipm(),
  });

  assert.equal(result.evidence.cropsap.available, false);
  assert.equal(result.evidence.cropsap.advisories.length, 0);
  assert.match(result.evidence.cropsap.notice, /district did not match/i);
});

test("does not treat training farms without a known location as Akola", () => {
  const result = buildCameraCropProtectionContext({
    crop: "Soybean",
    location: "",
    cropsap: cropsap(),
    ipm: ipm(),
  });

  assert.equal(result.evidence.location, null);
  assert.equal(result.evidence.universityReferences.length, 0);
  assert.equal(result.evidence.cropsap.available, false);
  assert.match(result.promptContext, /location.*not confirmed/i);
});

test("labels non-local IPM modules as regional references", () => {
  const result = buildCameraCropProtectionContext({
    crop: "Soybean",
    location: "Akola, Maharashtra, India",
    cropsap: cropsap(),
    ipm: ipm(),
  });

  assert.equal(result.evidence.ipmReferences[1].matchType, "regional-reference");
  assert.match(result.promptContext, /NOT a local recommendation/i);
});
