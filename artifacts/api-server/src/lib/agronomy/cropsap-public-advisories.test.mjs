import assert from "node:assert/strict";
import test from "node:test";
import {
  buildCropsapContext,
  parseCropsapAdvisories,
  parseCropsapFilters,
  CROPSAP_PUBLIC_SOURCE_URL,
} from "./cropsap-public-advisories.ts";

const originalFetch = globalThis.fetch;

const samplePage = `
<!doctype html>
<html><head><title>CROPSAP Dashboard</title></head><body>
<form method="get" action="#recent-advisory">
  <select name="crop_id" id="crop_id">
    <option value="">Select Crop</option>
    <option value="41">Soybean</option>
    <option value="48">Cotton</option>
    <option value="18">Gram / Chickpea / Bengal gram</option>
  </select>
  <select name="district_id" id="district_id">
    <option value="">Select District</option>
    <option value="11">Akola</option>
    <option value="2">Amravati</option>
  </select>
</form>
<table class="table-modern">
<thead><tr>
  <th>Advisory Date</th><th>Crop Name</th><th>Pest Name</th>
  <th>Incidence Status (ETL/NETL)</th><th>District</th><th>Taluka</th>
  <th>Village</th><th>Brief Advisory</th><th>Detail Advisory</th>
</tr></thead>
<tbody>
<tr>
<td><span>14/12/2026</span></td><td><strong>Pigeonpea / Tur</strong></td>
<td>Helicoverpa armigera</td><td><span>Near ETL (NETL)</span></td>
<td>Akola</td><td>Murtijapur</td><td>Khodad</td>
<td>Spray Chlorpyrifos @ 20 ml per 10 litres.</td>
<td>Use Chlorpyrifos @ 20 ml per 10 litres. Apply at a specified interval.</td>
</tr>
<tr>
<td>14/12/2026</td><td><strong>Pigeonpea / Tur</strong></td>
<td>Helicoverpa armigera</td><td>Near ETL (NETL)</td>
<td>Akola</td><td>Murtijapur</td><td>Khodad</td>
<td>Spray Chlorpyrifos @ 20 ml per 10 litres.</td>
<td>Use Chlorpyrifos @ 20 ml per 10 litres. Apply at a specified interval.</td>
</tr>
<tr>
<td>01/10/2026</td><td><strong>Soybean</strong></td><td>White grub</td>
<td>ETL</td><td>Akola</td><td>Akola</td><td>Patur Nandapur</td>
<td>Old treatment: Chlorpyrifos 20 ml.</td><td>Old treatment: Chlorpyrifos 20 ml.</td>
</tr>
</tbody></table>
<small>Showing 1 - 3 of 192 advisories</small>
</body></html>`;

function installFetchMock(options = {}) {
  const calls = [];
  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    calls.push(url);
    if (options.redirectToExternal && url.searchParams.has("district_id")) {
      return {
        ok: true,
        status: 200,
        url: "https://untrusted.example/advisory",
        text: async () => samplePage,
      };
    }
    return new Response(samplePage, {
      status: 200,
      headers: { "Content-Type": "text/html" },
    });
  };
  return calls;
}

test("parses the published crop and district filters from the public dashboard", () => {
  const filters = parseCropsapFilters(samplePage);
  assert.deepEqual(filters.crops, [
    { id: "41", name: "Soybean" },
    { id: "48", name: "Cotton" },
    { id: "18", name: "Gram / Chickpea / Bengal gram" },
  ]);
  assert.deepEqual(filters.districts, [
    { id: "11", name: "Akola" },
    { id: "2", name: "Amravati" },
  ]);
});

test("parses ETL status, crop, pest, location and ISO dates while deduplicating exact duplicate rows", () => {
  const parsed = parseCropsapAdvisories(samplePage);
  assert.equal(parsed.totalAdvisories, 192);
  assert.equal(parsed.advisories.length, 2);
  assert.equal(parsed.advisories[0].advisoryDate, "2026-12-14");
  assert.equal(parsed.advisories[0].crop, "Pigeonpea / Tur");
  assert.equal(parsed.advisories[0].pest, "Helicoverpa armigera");
  assert.equal(parsed.advisories[0].incidenceStatus, "Near ETL (NETL)");
  assert.equal(parsed.advisories[0].district, "Akola");
  assert.equal(parsed.advisories[0].taluka, "Murtijapur");
  assert.equal(parsed.advisories[0].village, "Khodad");
});

test("resolves Akola and Soybean, queries the public register and strips all chemical dose text from Gemini context", async () => {
  const calls = installFetchMock();
  try {
    const context = await buildCropsapContext({
      farmLocation: "Mauli Farm, Akola, Maharashtra",
      crop: "Soybean",
      now: new Date("2026-12-18T00:00:00.000Z"),
    });
    assert.equal(context.available, true);
    assert.deepEqual(context.district, { id: "11", name: "Akola" });
    assert.equal(context.crop?.id, "41");
    assert.equal(context.advisories.length, 1);
    assert.match(context.sourceUrl, /district_id=11/);
    assert.match(context.sourceUrl, /crop_id=41/);
    assert.match(context.promptContext, /2026-12-14/);
    assert.match(context.promptContext, /Near ETL/);
    assert.doesNotMatch(context.promptContext, /Chlorpyrifos|20 ml|10 litres/i);
    assert.match(context.promptContext, /not a diagnosis of the selected farm/i);
    assert.ok(calls.every((url) => url.protocol === "https:" && url.hostname === "cropsap.maharashtra.gov.in"));
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("does not infer an alert when the profile location has no exact district match", async () => {
  const calls = installFetchMock();
  try {
    const context = await buildCropsapContext({
      farmLocation: "Somewhere, Maharashtra",
      crop: "Soybean",
    });
    assert.equal(context.available, false);
    assert.deepEqual(context.advisories, []);
    assert.equal(calls.filter((url) => url.searchParams.has("district_id")).length, 0);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("excludes old records beyond the 60-day freshness window", async () => {
  installFetchMock();
  try {
    const context = await buildCropsapContext({
      farmLocation: "Akola",
      now: new Date("2026-12-18T00:00:00.000Z"),
    });
    assert.equal(context.available, true);
    assert.equal(context.advisories.length, 1);
    assert.equal(context.staleRecordsExcluded, 1);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("fails closed when the public dashboard redirects away from its verified HTTPS host", async () => {
  installFetchMock({ redirectToExternal: true });
  try {
    const context = await buildCropsapContext({
      districtId: "11",
      crop: "Cotton",
      now: new Date("2026-12-18T00:00:00.000Z"),
    });
    assert.equal(context.available, false);
    assert.deepEqual(context.advisories, []);
    assert.match(context.notice, /temporarily unavailable/i);
  } finally {
    globalThis.fetch = originalFetch;
  }
});

test("uses the official HTTPS CROPSAP hostname as its source", () => {
  assert.equal(CROPSAP_PUBLIC_SOURCE_URL, "https://cropsap.maharashtra.gov.in/");
});
