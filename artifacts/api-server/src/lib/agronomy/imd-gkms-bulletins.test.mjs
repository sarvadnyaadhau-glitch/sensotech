import assert from "node:assert/strict";
import test from "node:test";
import {
  buildImdGkmsDistrictBulletinUrl,
  fetchImdGkmsBulletin,
  matchMaharashtraDistrict,
} from "./imd-gkms-bulletins.ts";

test("matches only explicit Maharashtra district names in the farm location", () => {
  assert.equal(matchMaharashtraDistrict("Mauli Farm, Akola, Maharashtra"), "Akola");
  assert.equal(matchMaharashtraDistrict("Amravati, Maharashtra, India"), "Amravati");
  assert.equal(matchMaharashtraDistrict("Aurangabad, Maharashtra"), "Chhatrapati Sambhajinagar");
  assert.equal(matchMaharashtraDistrict("Osmanabad, Maharashtra"), "Dharashiv");
  assert.equal(matchMaharashtraDistrict("Akola-like demo location"), null);
  assert.equal(matchMaharashtraDistrict("Maharashtra"), null);
});

test("builds the official English district bulletin URL with encoded parameters", () => {
  const url = new URL(buildImdGkmsDistrictBulletinUrl("Chhatrapati Sambhajinagar"));
  assert.equal(url.origin, "https://imdagrimet.gov.in");
  assert.equal(url.pathname, "/Services/DistrictBulletin.php");
  assert.equal(url.searchParams.get("district"), "Chhatrapati Sambhajinagar");
  assert.equal(url.searchParams.get("state"), "Maharashtra");
  assert.equal(url.searchParams.get("language"), "English");
});

test("attaches only a validated official PDF and exposes provenance metadata", async () => {
  const pdf = Buffer.from("%PDF-1.4\n% mocked official bulletin");
  const context = await fetchImdGkmsBulletin({
    location: "Mauli Farm, Akola, Maharashtra",
    now: new Date("2026-12-19T08:00:00.000Z"),
    fetcher: async (url) => new Response(pdf, {
      status: 200,
      headers: { "content-type": "application/pdf" },
    }),
  });

  assert.equal(context.source.available, true);
  assert.equal(context.source.district, "Akola");
  assert.equal(context.source.documentType, "application/pdf");
  assert.equal(context.source.retrievedAt, "2026-12-19T08:00:00.000Z");
  assert.ok(context.documentPart?.inlineData.data);
  assert.equal(context.documentPart?.inlineData.mimeType, "application/pdf");
  assert.match(context.promptContext, /printed issue date/i);
  assert.match(context.promptContext, /forecast-validity/i);
  assert.match(context.promptContext, /Do not repeat or derive pesticide/i);
});

test("rejects non-official redirects", async () => {
  const context = await fetchImdGkmsBulletin({
    location: "Akola, Maharashtra",
    fetcher: async () => ({
      ok: true,
      status: 200,
      url: "https://example.com/fake.pdf",
      headers: new Headers({ "content-type": "application/pdf" }),
      arrayBuffer: async () => Buffer.from("%PDF-1.4"),
    }),
  });

  assert.equal(context.source.available, false);
  assert.equal(context.documentPart, undefined);
  assert.match(context.source.notice, /redirected outside/i);
});

test("rejects HTML or other non-PDF responses", async () => {
  const context = await fetchImdGkmsBulletin({
    location: "Akola",
    fetcher: async () => new Response("<html>not a PDF</html>", {
      status: 200,
      headers: { "content-type": "text/html" },
    }),
  });

  assert.equal(context.source.available, false);
  assert.equal(context.documentPart, undefined);
  assert.match(context.source.notice, /valid PDF/i);
});

test("rejects oversized PDF responses before attaching them", async () => {
  const context = await fetchImdGkmsBulletin({
    location: "Akola",
    fetcher: async () => new Response(null, {
      status: 200,
      headers: { "content-length": String(9 * 1024 * 1024) },
    }),
  });

  assert.equal(context.source.available, false);
  assert.equal(context.documentPart, undefined);
  assert.match(context.source.notice, /safe document-size limit/i);
});

test("returns unavailable instead of guessing when no district is supplied", async () => {
  let requested = false;
  const context = await fetchImdGkmsBulletin({
    location: "Western Maharashtra",
    fetcher: async () => {
      requested = true;
      throw new Error("must not fetch");
    },
  });

  assert.equal(context.source.available, false);
  assert.equal(context.source.district, null);
  assert.equal(requested, false);
  assert.match(context.promptContext, /do not invent an IMD advisory/i);
});
