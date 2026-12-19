import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPocraVillageSoilContext,
  fetchPocraDistricts,
  fetchPocraTalukas,
  fetchPocraVillages,
} from "./pocra-soil-context.ts";

const originalFetch = globalThis.fetch;

function installPoCRAMock() {
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = String(input);
    calls.push(url);
    let data = [];
    if (url.endsWith("/get_districts")) {
      data = [{ dtncode: 501, dtname: "Akola", is_pocra: 1 }];
    } else if (url.endsWith("/get_talukas?dtncode=501")) {
      data = [{ thncode: 3991, thname: "Akola", dtncode: 501 }];
    } else if (url.endsWith("/get_villages?thncode=3991")) {
      data = [{ vincode: 530111, vlname: "Babhulgaon", thncode: 3991, dtncode: 501 }];
    } else if (url.endsWith("/fetch_vill_other_soil_parameters?vincode=530111")) {
      data = [
        { id: 1, parameter: "Nitrogen [N]", min: 97.81, max: 131.11, unit: "kg/ha" },
        { id: 2, parameter: "Phosphorus [P]", min: 12.58, max: 29.42, unit: "kg/ha" },
        { id: 3, parameter: "Potassium [K]", min: 335.38, max: 686.72, unit: "kg/ha" },
        { id: 4, parameter: "pH", min: 7.62, max: 8.26, unit: "-" },
        { id: 5, parameter: "EC", min: 0.16, max: 0.48, unit: "mS/m" },
        { id: 6, parameter: "Bulk density", min: 1.34, max: 1.67, unit: "kg/m3" },
        { id: 7, parameter: "Invalid reversed range", min: 9, max: 2, unit: "unit" },
        { id: 8, parameter: "Invalid nonnumeric range", min: "x", max: 3, unit: "unit" },
      ];
    }
    return new Response(JSON.stringify({ data, status: 200 }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };
  return calls;
}

test("does not fetch or infer village soil data without an exact administrative selection", async () => {
  let calls = 0;
  globalThis.fetch = async () => {
    calls += 1;
    throw new Error("Unexpected network request");
  };
  try {
    const result = await buildPocraVillageSoilContext(null);
    assert.equal(result.available, false);
    assert.deepEqual(result.parameters, []);
    assert.equal(calls, 0);
    assert.match(result.promptContext, /no exact village was selected/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("loads official selectors and attaches validated village-wide NBSS ranges", async () => {
  const calls = installPoCRAMock();
  try {
    const [districts, talukas, villages] = await Promise.all([
      fetchPocraDistricts(),
      fetchPocraTalukas(501),
      fetchPocraVillages(3991),
    ]);
    assert.deepEqual(districts.map((item) => item.dtname), ["Akola"]);
    assert.deepEqual(talukas.map((item) => item.thname), ["Akola"]);
    assert.deepEqual(villages.map((item) => item.vlname), ["Babhulgaon"]);

    const result = await buildPocraVillageSoilContext({
      districtCode: "501",
      talukaCode: "3991",
      villageCode: "530111",
    });
    assert.equal(result.available, true);
    assert.equal(result.village?.name, "Babhulgaon");
    assert.equal(result.taluka?.name, "Akola");
    assert.equal(result.district?.name, "Akola");
    assert.equal(result.parameters.length, 6);
    assert.equal(result.parameters.find((item) => item.parameter.includes("Nitrogen"))?.min, 97.81);
    assert.equal(result.parameters.find((item) => item.parameter.includes("Nitrogen"))?.unit, "kg/ha");
    assert.equal(result.dataDate, null);
    assert.match(result.promptContext, /not a farm-specific soil test/i);
    assert.match(result.promptContext, /Never.*calculate fertilizer/i);
    assert.ok(calls.some((url) => url.includes("fetch_vill_other_soil_parameters?vincode=530111")));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("rejects a taluka code that does not belong to the selected district", async () => {
  installPoCRAMock();
  try {
    const result = await buildPocraVillageSoilContext({
      districtCode: "501",
      talukaCode: "3992",
      villageCode: "530111",
    });
    assert.equal(result.available, false);
    assert.deepEqual(result.parameters, []);
    assert.match(result.notice, /does not belong/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});
