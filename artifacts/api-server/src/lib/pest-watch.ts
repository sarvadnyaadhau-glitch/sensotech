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

// Forecast providers include the current calendar day. Day 1 here means
// tomorrow in India, and day 10 is ten calendar days after issuance.
export function selectFuturePestWatchDays<T extends { date: string }>(
  daily: readonly T[], now = new Date(),
) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(now);
  const value = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  const today = Date.UTC(Number(value.year), Number(value.month) - 1, Number(value.day));
  const expectedDates = Array.from({ length: 10 }, (_, i) =>
    new Date(today + (i + 1) * 86_400_000).toISOString().slice(0, 10),
  );
  const days = expectedDates.flatMap((date) => {
    const matches = daily.filter((day) => day.date === date);
    // Duplicate dates are ambiguous; don't silently pick one.
    return matches.length === 1 ? matches : [];
  });
  return { days, expectedDates, missingDates: expectedDates.filter((date) => !days.some((day) => day.date === date)) };
}

type PestWatchWeatherDay = {
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationMm: number | null;
  relativeHumidityMaxPercent: number | null;
  relativeHumidityMinPercent: number | null;
};

function finite(value: number | null): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

export function buildPestForecastResearchCandidates(input: {
  crop: string;
  district: string | null;
  futureDays: readonly PestWatchWeatherDay[];
}) {
  const crop = input.crop.trim().toLowerCase();
  if (!["cotton", "kapas", "kapus", "कपास", "कापूस"].includes(crop) || !input.district) return [];
  const complete = input.futureDays.length === 10;
  const every = (check: (day: PestWatchWeatherDay) => boolean) => complete && input.futureDays.every(check);
  const rawWeatherAvailable = [
    { field: "Max_T", available: every((day) => finite(day.temperatureMaxC) && finite(day.temperatureMinC) && day.temperatureMaxC >= day.temperatureMinC) },
    { field: "Min_T", available: every((day) => finite(day.temperatureMaxC) && finite(day.temperatureMinC) && day.temperatureMaxC >= day.temperatureMinC) },
    { field: "RF", available: every((day) => finite(day.precipitationMm) && day.precipitationMm >= 0) },
  ].filter((item) => item.available).map((item) => item.field);
  const candidate = {
    id: "icar-nriipm-cpbfs",
    title: "ICAR-NRIIPM Cotton Pink Bollworm Forecasting System",
    pests: ["Pink bollworm"],
    scope: "Maharashtra cotton",
    sourceUrl: "https://nriipm.res.in/CPBFS/Default.aspx",
    methodologyUrl: "https://nriipm.res.in/CPBFS/Method1.aspx",
    reportedLeadTime: "Provider describes 1–2 weeks; this is not a measured SENSOTECH lead time.",
    status: "research-only" as const,
    rawWeatherAvailable,
    modelInputsUnverified: ["Max_T", "Max_T_Dev", "Min_T", "Min_T_Dev", "RH", "RF", "MAI", "SMI"],
    missingRequirements: [
      "Official model access and input aggregation/units, reference climatology and moisture-index definitions",
      "Historical forecast/observed trap and scouting records for local crop stages",
      "Independent prospective 8- and 10-day validation",
    ],
    note: "Daily forecast values are raw context, not validated model features. Daily RH extrema are not the required RH statistic; soil sensor moisture, NDMI and NISAR moisture are not interchangeable with SMI or MAI. No external model call or pest forecast was made.",
  };
  const candidates = [candidate, {
    id: "icar-cicr-pbw-thermal-2021",
    title: "ICAR-CICR pink bollworm phenology study (2021)",
    pests: ["Pink bollworm"],
    scope: "Cotton; field calibration in Nagpur and research across Indian cotton zones",
    sourceUrl: "https://doi.org/10.1038/s41598-020-80184-6",
    methodologyUrl: "https://pmc.ncbi.nlm.nih.gov/articles/PMC7801711/",
    reportedLeadTime: "Thermal development model for successive moth peaks; no verified SENSOTECH 8–10-day outbreak lead.",
    status: "research-only" as const,
    rawWeatherAvailable: rawWeatherAvailable.filter((name) => name === "Max_T" || name === "Min_T"),
    modelInputsUnverified: ["Verified prior moth-catch peak", "Continuous observed daily min/max temperature", "Archived issue-date forecast temperatures"],
    missingRequirements: ["Access to local trap and temperature series", "Compare date convention and calculation against original model", "Independent local prospective validation"],
    note: "An offline experimental thermal calculation is implemented. The model does not estimate infestation probability or economic threshold crossing and does not run in the farmer-facing prediction path.",
  }];
  if (input.district === "Akola") {
    candidates.push({
      id: "akola-cotton-sucking-pests-2018",
      title: "PDKV / ICAR Akola cotton forewarning study (2018)",
      pests: ["Aphids", "Thrips", "Leafhoppers"],
      scope: "Akola cotton",
      sourceUrl: "https://doi.org/10.54386/jam.v20i1.507",
      methodologyUrl: "https://journal.agrimetassociation.org/index.php/jam/article/view/507",
      reportedLeadTime: "Study reports 2–3 weeks for first appearance and population outcomes; not an operational farm-level 10-day prediction.",
      status: "research-only",
      rawWeatherAvailable: [],
      modelInputsUnverified: ["Historical weekly weather indices", "Sowing date and crop age", "Study coefficients and target definitions"],
      missingRequirements: ["Reproduce equations and input windows from full paper", "Obtain current Akola observations and run independent field-season backtests"],
      note: "Historical research candidate only; not a running or locally revalidated SENSOTECH model.",
    });
  }
  return candidates;
}
