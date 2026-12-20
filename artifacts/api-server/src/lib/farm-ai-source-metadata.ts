export type FarmAiActionPlanSourceMetadataInput = {
  sensorFresh: boolean;
  weatherAvailable: boolean;
  weatherSource?: { provider: string; fetchedAt: string; location: string } | null;
  satelliteAvailable: boolean;
  cameraScanAvailable?: boolean;
  pdkvAdvisories: unknown[];
  pdkv2026Recommendations: unknown[];
  mpkv2026Recommendations: unknown[];
  vnmkv2026VarietyReferences: unknown[];
  dbskkvAgronomy2023Recommendations: unknown[];
  pocraSoilContext: unknown;
  cropsapContext: unknown;
  ipmContext: unknown;
  gkmsContext: unknown;
  akolaDsaContext: unknown;
  mahabeejContext: unknown;
  hortsapContext: unknown;
  gsdaGroundwaterSource: unknown;
  icarBhoomiSoilReference: unknown;
  mahavedhWeatherSource: unknown;
  marketPriceSources: unknown;
  fallback?: boolean;
};

/**
 * Keep the action-plan source payload consistent with the source context
 * actually used to generate the plan. In particular, VNMKV variety-release
 * references must be surfaced beside the other university references.
 */
export function buildFarmAiActionPlanSourceMetadata(
  input: FarmAiActionPlanSourceMetadataInput,
) {
  return {
    sensorFresh: input.sensorFresh,
    weatherAvailable: input.weatherAvailable,
    ...(input.weatherSource ? { weatherSource: input.weatherSource } : {}),
    satelliteAvailable: input.satelliteAvailable,
    cameraScanAvailable: input.cameraScanAvailable ?? false,
    pdkvAdvisories: input.pdkvAdvisories,
    pdkv2026Recommendations: input.pdkv2026Recommendations,
    mpkv2026Recommendations: input.mpkv2026Recommendations,
    vnmkv2026VarietyReferences: input.vnmkv2026VarietyReferences,
    dbskkvAgronomy2023Recommendations: input.dbskkvAgronomy2023Recommendations,
    pocraSoilContext: input.pocraSoilContext,
    cropsapContext: input.cropsapContext,
    ipmContext: input.ipmContext,
    gkmsContext: input.gkmsContext,
    akolaDsaContext: input.akolaDsaContext,
    mahabeejContext: input.mahabeejContext,
    hortsapContext: input.hortsapContext,
    gsdaGroundwaterSource: input.gsdaGroundwaterSource,
    icarBhoomiSoilReference: input.icarBhoomiSoilReference,
    mahavedhWeatherSource: input.mahavedhWeatherSource,
    marketPriceSources: input.marketPriceSources,
    ...(input.fallback === true ? { fallback: true } : {}),
  };
}
