export interface PestWatchReadinessInput {
  crop: string;
  cropStage: string;
  availableForecastDays: number;
  recentCropsapRecords: number;
  hasFarmerScoutingNotes: boolean;
  hasSavedSatelliteContext: boolean;
}

/**
 * SENSOTECH deliberately has no production pest-risk model registered yet.
 * This deterministic gate prevents the language model or satellite imagery
 * from fabricating a probability or outbreak date until a crop × pest ×
 * region × stage model has been locally validated and registered.
 */
export function buildTenDayPestWatchReadiness(input: PestWatchReadinessInput) {
  const crop = input.crop.trim();
  const cropStage = input.cropStage.trim();
  const cropKnown = Boolean(crop) && !/^(not confirmed|unknown|not supplied|not sure)$/i.test(crop);
  const cropStageKnown = Boolean(cropStage) && !/^(not supplied|not sure|not-sure|not-specified|unknown)$/i.test(cropStage);
  const forecastDays = Math.max(0, Math.min(10, Math.floor(input.availableForecastDays)));

  const missingEvidence: string[] = [];
  if (!cropKnown) missingEvidence.push("crop");
  if (!cropStageKnown) missingEvidence.push("crop-stage");
  if (forecastDays < 10) missingEvidence.push("complete-10-day-weather-window");
  missingEvidence.push("locally-validated-crop-pest-model");
  missingEvidence.push("verified-field-trap-or-scouting-observations");

  return {
    horizonDays: 10 as const,
    forecastDaysAvailable: forecastDays,
    cropKnown,
    cropStageKnown,
    recentCropsapRecords: Math.max(0, input.recentCropsapRecords),
    farmerScoutingNotesProvided: input.hasFarmerScoutingNotes,
    savedSatelliteContextAvailable: input.hasSavedSatelliteContext,
    modelStatus: "not-registered" as const,
    forecastStatus: "not-issued" as const,
    pestRisk: null,
    probability: null,
    missingEvidence,
    canIssuePestForecast: false as const,
    interpretation:
      "Weather, recent district surveillance and satellite context may help prepare field scouting. They are not a validated crop-pest forecast and cannot establish that a pest will arrive in this field.",
  };
}
