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
  if (!input.district) return [];
  const complete = input.futureDays.length === 10;
  const every = (check: (day: PestWatchWeatherDay) => boolean) => complete && input.futureDays.every(check);
  const rawWeatherAvailable = [
    { field: "Max_T", available: every((day) => finite(day.temperatureMaxC) && finite(day.temperatureMinC) && day.temperatureMaxC >= day.temperatureMinC) },
    { field: "Min_T", available: every((day) => finite(day.temperatureMaxC) && finite(day.temperatureMinC) && day.temperatureMaxC >= day.temperatureMinC) },
    { field: "RF", available: every((day) => finite(day.precipitationMm) && day.precipitationMm >= 0) },
  ].filter((item) => item.available).map((item) => item.field);
  const research = (id: string, title: string, pests: string[], scope: string, sourceUrl: string,
    reportedLeadTime: string, modelInputsUnverified: string[], note: string) => ({
      id, title, pests, scope, sourceUrl, methodologyUrl: sourceUrl, reportedLeadTime,
      status: "research-only" as const, rawWeatherAvailable,
      modelInputsUnverified,
      missingRequirements: ["Study-compatible inputs, trained parameters or reference data", "Archived forecasts and local field observations", "Independent prospective 8- and 10-day validation"],
      note,
    });
  if (["soybean", "soy bean", "soya bean", "soya", "सोयाबीन"].includes(crop)) {
    return [
      research("icar-soybean-girdle-beetle-2021", "ICAR soybean girdle beetle weather research (2021)",
        ["Girdle beetle"], "Maharashtra; Vidarbha, Madhya Maharashtra and Marathwada",
        "https://doi.org/10.54386/jam.v23i2.65", "Weekly peak-incidence research; not a verified 8–10 day field forecast.",
        ["Study-compatible weekly Tmax and mean RH", "Weekly rainfall", "Lag weeks 1 and 2", "Standardization statistics for the regression"],
        "An offline range-comparison helper is implemented, not the regression. Daily forecast RH extrema cannot substitute for weekly mean RH."),
      research("icar-soybean-helicoverpa-2019", "ICAR soybean pod borer forewarning (2019)",
        ["Helicoverpa armigera"], "20 Maharashtra districts, CROPSAP 2010–15",
        "https://doi.org/10.54386/jam.v21i4.286", "Weekly larval population model; independent predicted R² 0.2813, not accuracy or 10-day lead.",
        ["Current and preceding weekly weather", "Polynomial coefficients and normalization", "Validated larval counts"],
        "Limited predictive performance requires comparison to a seasonal baseline. No model weights or field prediction are available here."),
      research("icar-crida-soybean-semilooper-2021", "ICAR-CRIDA soybean semilooper hybrid model (2021)",
        ["Soybean semilooper (Chrysodeixis acuta)"], "Eight Maharashtra seasons",
        "https://www.icar-crida.res.in/assets_c/img/Annualreports/AR21.pdf#page=46", "Research reports potential one-week lead, not 8–10 days.",
        ["Prior weekly incidence series", "Temperature deviations from source climatology", "Rainfall", "Fitted ARIMAX and ANN parameters"],
        "Research reference; no operational model access or validated local output."),
      research("icar-soybean-rust-2021", "ICAR-NSRI soybean rust weather context (2021)",
        ["Soybean rust (Phakopsora pachyrhizi)"], "Rust-prone areas including southern Maharashtra",
        "https://icar-nsri.res.in/pdfdoc/ExtensionBulletin2021E.pdf#page=37", "Weather favourability context; no validated lead time.",
        ["Hourly canopy temperature and RH", "Continuous leaf wetness measured or independently modelled", "Crop stage and pathogen evidence"],
        "Offline weather-condition check only. No leaf wetness inference from daily RH, NDMI or rainfall; no fungus diagnosis."),
    ];
  }
  if (["pigeonpea", "pigeon pea", "tur", "toor", "arhar", "तूर", "अरहर"].includes(crop)) {
    return [
      research("pdkv-pigeonpea-helicoverpa-2010", "PDKV Akola pigeonpea pod borer field study (2010)",
        ["Helicoverpa armigera"], "Akola, rainfed plots, 2009–10",
        "https://www.pdkv.ac.in/pkv_journal/PKVResJ-Vol.34%28II%29-2010.pdf#page=108", "Seasonal association study; no independently validated lead time.",
        ["Crop phenology", "Weekly temperature, evaporation, morning/evening RH", "Trap catches and larval counts"],
        "Local historical research does not establish a predictive equation or causality."),
      research("icar-pigeonpea-sterility-mosaic-2020", "ICAR pigeonpea sterility mosaic forecasting (2020)",
        ["Sterility mosaic disease (viral, mite-vectored)"], "Rahuri and three other Indian locations, six kharif seasons",
        "https://doi.org/10.56093/ijas.v90i10.107971", "Lagged weekly weather research; not a verified forecast lead.",
        ["Location-specific fitted SVR/ANN parameters", "Morning/evening RH in lag weeks", "Disease and vector observations"],
        "Not a fungal disease. Regional relationships differ; Rahuri model cannot be transferred to Vidarbha without validation."),
      research("icrisat-pigeonpea-phytophthora-2019", "ICRISAT/ICAR pigeonpea Phytophthora forewarning research (2019)",
        ["Phytophthora blight (oomycete)"], "Indian research; local applicability unverified",
        "https://oar.icrisat.org/11479/1/Sharma%20et%20al%2C%202019%20_Bali%20_Digitally%20enabled%20climate.pdf#page=1", "Research reports model development; cross-site and year validation needed.",
        ["Crop age", "Weather indices", "Trained parameters", "Field-confirmed disease observations"],
        "Not a locally validated fungal prediction; no operational weights or 10-day results."),
    ];
  }
  if (["chickpea", "chick pea", "gram", "bengal gram", "chana", "harbhara", "चना", "हरभरा"].includes(crop)) {
    return [
      research("mpkv-chickpea-helicoverpa-2020", "MPKV/ICAR Rahuri chickpea pod borer forewarning (2020)",
        ["Helicoverpa armigera"], "Rahuri, Maharashtra; 10 training seasons, 3 independent validation seasons",
        "https://doi.org/10.5958/0974-8172.2020.00053.X", "Weekly trap peak model; no measured SENSOTECH 10-day lead.",
        ["Current and three preceding weekly weather windows", "Study coefficients and aggregation", "Field trap counts"],
        "Adult trap peaks do not establish larval infestation or crop damage; validate in Vidarbha."),
      research("pdkv-chickpea-helicoverpa-2010", "PDKV Akola chickpea pod borer field study (2010)",
        ["Helicoverpa armigera"], "Akola, rainfed plots, 2009–10",
        "https://www.pdkv.ac.in/pkv_journal/PKVResJ-Vol.34%28II%29-2010.pdf#page=108", "Historical weather and host association, not a forecast model.",
        ["Crop phenology", "Temperature and evaporation", "Larval counts"],
        "Trap-catch/larval association was not significant in the chickpea observations; do not substitute trap catches for larval counts."),
      research("chickpea-dry-root-rot-2021", "Chickpea dry root rot ANN research (2021)",
        ["Dry root rot (fungal)"], "Indian multi-location field study; local transfer unverified",
        "https://doi.org/10.1038/s41598-021-85928-6", "Seasonal rainfall/temperature ANN, not a daily 10-day forecast.",
        ["October–November mean max temperature", "November–January cumulative rainfall", "Validated soil moisture and pathogen observations", "Fitted ANN parameters"],
        "Seasonal covariates must not be filled with ten-day weather or fabricated future seasonal totals; drought alone does not prove root rot."),
    ];
  }
  if (!["cotton", "kapas", "kapus", "कपास", "कापूस"].includes(crop)) return [];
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
