export type FarmRecommendationEvidenceInput = {
  pdkvSoilScience: string;
  pdkvAgresco2026: string;
  mpkv2026: string;
  vnmkv2026: string;
  dbskkv2023: string;
  pocraVillageSoil: string;
  cropsapSurveillance: string;
  icarIpm: string;
  imdGkms: string;
  akolaDistrictBaseline: string;
  mahabeejSeedPortfolio: string;
  hortsapHistorical: string;
};

/**
 * Organize already-matched Maharashtra/ICAR source contexts for the Farm AI
 * recommendation prompt. This does not upgrade a source's evidence quality:
 * each source builder remains responsible for crop/location/date matching.
 */
export function buildFarmRecommendationEvidenceContext(
  input: FarmRecommendationEvidenceInput,
): string {
  const section = (title: string, entries: Array<[string, string]>): string => {
    const content = entries
      .filter(([, value]) => typeof value === "string" && value.trim().length > 0)
      .map(([label, value]) => label + ":\n" + value.trim());
    return content.length ? title + "\n" + content.join("\n\n") : "";
  };

  const sections = [
    section("CROP PRODUCTION, SOIL MANAGEMENT AND UNIVERSITY RESEARCH", [
      ["Dr. PDKV Akola — Soil Science references", input.pdkvSoilScience],
      ["Dr. PDKV Akola — Joint AGRESCO 2026", input.pdkvAgresco2026],
      ["MPKV Rahuri — 2026 research recommendations", input.mpkv2026],
      ["VNMKV Parbhani — 2026 variety-release references", input.vnmkv2026],
      ["DBSKKV — 2023 Konkan agronomy reference", input.dbskkv2023],
    ]),
    section("SOIL AND DISTRICT BACKGROUND — NOT FARM MEASUREMENTS", [
      ["PoCRA / NBSS village soil context", input.pocraVillageSoil],
      ["Maharashtra DES Akola district baseline", input.akolaDistrictBaseline],
    ]),
    section("CROP PROTECTION, PEST SURVEILLANCE AND WEATHER BULLETINS", [
      ["CROPSAP recent village-level surveillance", input.cropsapSurveillance],
      ["ICAR-NRIIPM integrated pest-management references", input.icarIpm],
      ["IMD GKMS district agrometeorological bulletin", input.imdGkms],
      ["HORTSAP 2025 historical surveillance", input.hortsapHistorical],
    ]),
    section("SEED AND VARIETY CATALOGUE REFERENCES", [
      ["MAHABEEJ / MSSCL seed portfolio", input.mahabeejSeedPortfolio],
    ]),
  ].filter(Boolean);

  return [
    "MAHARASHTRA AGRONOMY EVIDENCE PACK:",
    "The source builders have already filtered the records against the supplied crop, location, season, soil, irrigation, crop stage and/or publication date wherever those fields are available. Respect each source's own match limitations.",
    "Use relevant matched records to make the crop, fertilizer, watering and field-check recommendations specific. Prefer an applicable local university record over generic advice; do not cite a source that returned no match as support.",
    "CROP recommendation: use crop-production and cropping-system records only when the crop and all stated location/season/soil/irrigation conditions match. A variety-release or seed-catalogue entry identifies a variety; it does not prove that the crop is suitable for this farm.",
    "FERTILIZER recommendation: use matched university nutrient/soil-management evidence to explain the locally relevant approach. Do not calculate or prescribe a dose from raw sensor values, village ranges or research text. Require a current applicable package and laboratory soil test for exact quantities.",
    "WATERING recommendation: use matched water-management research only within its stated conditions, alongside fresh SENSOTECH sensor readings and the current forecast. A forecast or shallow gridded soil estimate is not proof of field/root-zone moisture.",
    "PEST and crop-protection actions: use recent CROPSAP records as a scouting trigger for the named village/crop only, and use location-matched ICAR-NRIIPM IPM guidance for safe checks. Validate the printed issue date and validity window of an IMD GKMS bulletin before calling it current. HORTSAP 2025 is historical context only.",
    "PoCRA/NBSS village ranges and Akola DES district statistics are background context, never measurements from the selected farm. Do not calculate doses, farm yields or farm profitability from them.",
    "When two sources disagree or applicability is uncertain, state the limitation and recommend field verification or local KVK/SAU confirmation rather than blending incompatible figures.",
    ...sections,
  ].join("\n\n");
}
