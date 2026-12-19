import test from "node:test";
import assert from "node:assert/strict";

import {
  MAHABEEJ_CATALOGUE_UPDATED_AT,
  buildMahabeejContext,
  validateMahabeejPortfolio,
} from "./mahabeej-seed-portfolio.ts";

test("returns Maharashtra MSSCL product references for the matching crop", () => {
  const result = buildMahabeejContext({
    crop: "Moong",
    location: "Mauli Farm, Akola, Maharashtra",
  });

  assert.equal(result.source.available, true);
  assert.equal(result.source.districtOrState, "Maharashtra");
  assert.equal(result.source.catalogueUpdatedAt, MAHABEEJ_CATALOGUE_UPDATED_AT);
  assert.deepEqual(
    result.source.references.map((item) => item.variety).sort(),
    ["Unnati", "Utkarsha"],
  );
});

test("returns cotton portfolio references for a Maharashtra farm without claiming availability", () => {
  const result = buildMahabeejContext({ crop: "cotton", location: "Nanded, Maharashtra" });

  assert.equal(result.source.references.length, 3);
  assert.ok(result.source.references.every((item) => item.crop === "Cotton"));
  assert.match(result.source.notice, /not a current stock feed/i);
  assert.match(result.promptContext, /Do not state that a seed is currently available/i);
});

test("supports crop/variety discovery from the farmer question", () => {
  const result = buildMahabeejContext({
    crop: "not confirmed",
    location: "Akola",
    question: "Tell me about Mahabeej-704 jowar hybrid",
  });

  assert.ok(result.source.references.some((item) => item.id === "mahabeej-sorghum-704"));
});

test("does not expose the Maharashtra portfolio outside Maharashtra", () => {
  const result = buildMahabeejContext({ crop: "moong", location: "Indore, Madhya Pradesh" });

  assert.equal(result.source.available, false);
  assert.equal(result.source.references.length, 0);
});

test("does not invent a match when crop and variety are absent", () => {
  const result = buildMahabeejContext({ crop: "not confirmed", location: "Akola, Maharashtra" });

  assert.equal(result.source.available, false);
  assert.equal(result.source.references.length, 0);
});

test("keeps the official portfolio data internally valid", () => {
  const validation = validateMahabeejPortfolio();

  assert.equal(validation.valid, true, validation.errors.join("; "));
  assert.equal(validation.count, 23);
});

test("prompt context clearly separates official catalogue evidence from farm advice", () => {
  const result = buildMahabeejContext({ crop: "tur", location: "Akola, Maharashtra" });

  assert.equal(result.source.references.length, 1);
  assert.match(result.promptContext, /dated official portfolio references only/i);
  assert.match(result.promptContext, /latest district university\/KVK package/i);
  assert.match(result.promptContext, /not an expected farm yield or guarantee/i);
});
