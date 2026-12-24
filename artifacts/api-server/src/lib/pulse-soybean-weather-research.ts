/**
 * Offline source-range comparisons, not pest or disease prediction models.
 * No probabilities, treatments, or farmer-facing alerts. Do not route these
 * outputs into a production risk score without independent validation.
 */
const unavailable = (reason: string) => ({
  status: "insufficient-evidence" as const, reason,
  pestRisk: null, probability: null, canIssuePestAlert: false as const,
});
type Week = { year: number; smw: number; meanMaxC: number; meanRH: number; totalRainMm: number };
const validWeek = (w: Week) => Number.isInteger(w.year) && Number.isInteger(w.smw) &&
  [w.meanMaxC, w.meanRH, w.totalRainMm].every(Number.isFinite) &&
  w.meanMaxC >= -60 && w.meanMaxC <= 65 && w.meanRH >= 0 && w.meanRH <= 100 && w.totalRainMm >= 0;

/** Paper DOI 10.54386/jam.v23i2.65: peak-week reported ranges, not a fitted regression. */
export function compareSoybeanGirdleBeetleWeatherProfile(input: {
  target: Week; lag1: Week; lag2: Week;
  // Set only after confirming the source-compatible averaging conventions.
  aggregationVerified: boolean; evidenceId: string;
}) {
  const { target, lag1, lag2 } = input;
  if (!input.aggregationVerified || !input.evidenceId.trim() ||
      ![target, lag1, lag2].every(validWeek)) return unavailable("STUDY_COMPATIBLE_WEEKLY_INPUTS_REQUIRED");
  if (target.smw < 34 || target.smw > 37 || lag1.year !== target.year || lag2.year !== target.year ||
      lag1.smw !== target.smw - 1 || lag2.smw !== target.smw - 2) return unavailable("STUDY_PEAK_WINDOW_AND_CONTIGUOUS_LAGS_REQUIRED");
  const ranges = [
    ["TMax0", target.meanMaxC, 28.6, 31.6],
    ["RH0", target.meanRH, 85.2, 91.8],
    ["RF0", target.totalRainMm, 31.8, 119.2],
    ["RH-1", lag1.meanRH, 86.3, 92.6],
    ["RF-1", lag1.totalRainMm, 38.1, 76.4],
    ["TMax-2", lag2.meanMaxC, 27.7, 30.8],
    ["RF-2", lag2.totalRainMm, 23.3, 60.7],
  ] as const;
  const comparisons = ranges.map(([feature, value, min, max]) => ({ feature, value, min, max, matches: value >= min && value <= max }));
  return {
    status: "research-comparison" as const, comparisons,
    matchesReportedProfile: comparisons.every(c => c.matches),
    pestRisk: null, probability: null, canIssuePestAlert: false as const,
    interpretation: "Similarity to published peak-week weather ranges is not a pest forecast; a non-match does not establish safety.",
  };
}

type WetnessHour = {
  // Full hourly interval beginning at timestamp; canopy inputs, not a daily proxy.
  startAt: string; temperatureC: number; relativeHumidityPercent: number; leafWet: boolean | null;
};
/** ICAR-NSRI 2021 extension bulletin: described rust-conducive conditions,
 * not a validated infection model. Require explicitly documented leaf wetness. */
export function compareSoybeanRustWeatherConditions(input: {
  hours: readonly WetnessHour[];
  cropStage: string;
  wetnessSource: "field-measured" | "independently-validated-model" | "unknown";
  evidenceId: string;
}) {
  if (!["flowering", "फूल", "फुलोरा"].includes(input.cropStage.trim().toLowerCase()) ||
      !["field-measured", "independently-validated-model"].includes(input.wetnessSource) ||
      !input.evidenceId.trim() || input.hours.length < 3 || input.hours.length > 240) {
    return unavailable("FLOWERING_AND_DOCUMENTED_HOURLY_CANOPY_WETNESS_REQUIRED");
  }
  let previous = NaN, run = 0;
  const matchingIntervals: Array<{ startAt: string; endAt: string; hours: number }> = [];
  let runStart = 0;
  function finish(end: number) {
    if (run >= 3) matchingIntervals.push({ startAt: new Date(runStart).toISOString(), endAt: new Date(end).toISOString(), hours: run });
  }
  for (const [i, h] of input.hours.entries()) {
    const ms = Date.parse(h.startAt);
    if (!/^\d{4}-\d{2}-\d{2}T\d{2}:00:00(?:\.000)?Z$/.test(h.startAt) || !Number.isFinite(ms) ||
      new Date(ms).toISOString() !== h.startAt.replace(/Z$/, h.startAt.includes(".") ? "Z" : ".000Z") ||
      (i > 0 && ms - previous !== 3600000) ||
      !Number.isFinite(h.temperatureC) || h.temperatureC < -60 || h.temperatureC > 65 ||
      !Number.isFinite(h.relativeHumidityPercent) || h.relativeHumidityPercent < 0 || h.relativeHumidityPercent > 100 ||
      typeof h.leafWet !== "boolean") return unavailable("CONTIGUOUS_VALID_HOURLY_INPUTS_REQUIRED");
    const matches = h.leafWet && h.temperatureC >= 22 && h.temperatureC <= 27 &&
      h.relativeHumidityPercent >= 80 && h.relativeHumidityPercent <= 90;
    if (matches) {
      if (!run) runStart = ms;
      run++;
    } else {
      finish(ms);
      run = 0;
    }
    previous = ms;
  }
  finish(previous + 3600000);
  return {
    status: "research-comparison" as const, matchingIntervals,
    pestRisk: null, probability: null, canIssuePestAlert: false as const,
    interpretation: "A match to the described wet, humid temperature conditions is not a fungus detection or infection probability. Non-matching conditions do not rule out rust.",
  };
}
