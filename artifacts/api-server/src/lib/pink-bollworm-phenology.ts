/**
 * Experimental research implementation of the single-sine horizontal
 * cut-off method described in DOI 10.1038/s41598-020-80184-6.
 * This module estimates thermal milestones for successive male-moth peaks;
 * it is NOT an outbreak predictor or a validated SENSOTECH model.
 * Keep offline until independent validation; no farmer-facing alerts.
 */
export const PBW_PHENOLOGY = {
  lowerC: 13,
  upperC: 34,
  generationDegreeDays: 500,
  researchBand: [490, 510] as const,
  source: "https://doi.org/10.1038/s41598-020-80184-6",
} as const;

export interface TemperatureDay {
  date: string;
  minC: number;
  maxC: number;
}

const dayMs = 86400000;
function dateMs(date: string) {
  const ms = Date.parse(date + "T00:00:00Z");
  return /^\d{4}-\d{2}-\d{2}$/.test(date) && Number.isFinite(ms) &&
    new Date(ms).toISOString().slice(0, 10) === date ? ms : NaN;
}
function dateAt(ms: number) { return new Date(ms).toISOString().slice(0, 10); }

function validTemperature(min: number, max: number) {
  return Number.isFinite(min) && Number.isFinite(max) && min <= max && min >= -60 && max <= 65;
}

/** Daily mean positive excess above threshold for a single sinusoidal cycle. */
function meanExcess(min: number, max: number, threshold: number) {
  if (max <= threshold) return 0;
  const mean = (min + max) / 2;
  if (min >= threshold) return mean - threshold;
  const amplitude = (max - min) / 2;
  const angle = Math.asin((threshold - mean) / amplitude);
  return ((mean - threshold) * (Math.PI / 2 - angle) + amplitude * Math.cos(angle)) / Math.PI;
}

/** Integrates capped temperature above the lower threshold, in Celsius-days. */
export function pinkBollwormDegreeDays(minC: number, maxC: number) {
  if (!validTemperature(minC, maxC)) throw new Error("INVALID_DAILY_TEMPERATURE");
  const dd = meanExcess(minC, maxC, PBW_PHENOLOGY.lowerC) - meanExcess(minC, maxC, PBW_PHENOLOGY.upperC);
  return Math.max(0, Math.min(PBW_PHENOLOGY.upperC - PBW_PHENOLOGY.lowerC, dd));
}

export interface PhenologyResearchInput {
  // A previously observed male-moth catch peak, confirmed by a field investigator.
  // Never use a satellite anomaly, sowing date, or an unverified note as biofix.
  peak: { date: string; confirmedOn: string; evidenceId: string; verified: boolean };
  asOfDate: string; // IST calendar date of last COMPLETE observed weather day
  observed: readonly TemperatureDay[];
  forecast: readonly TemperatureDay[];
}

function exactWindow(rows: readonly TemperatureDay[], start: number, end: number) {
  const byDate = new Map<string, TemperatureDay>();
  for (const row of rows) {
    const date = dateMs(row.date);
    if (!Number.isFinite(date) || date < start || date > end || byDate.has(row.date) ||
      !validTemperature(row.minC, row.maxC)) return null;
    byDate.set(row.date, row);
  }
  const ordered: TemperatureDay[] = [];
  for (let day = start; day <= end; day += dayMs) {
    const row = byDate.get(dateAt(day));
    if (!row) return null;
    ordered.push(row);
  }
  return ordered;
}

export function estimatePinkBollwormThermalWindow(input: PhenologyResearchInput) {
  const reject = (reason: string) => ({
    status: "insufficient-evidence" as const, reason, experimental: true as const,
    pestRisk: null, probability: null, canIssuePestAlert: false as const,
  });
  const peak = dateMs(input.peak.date);
  const confirmed = dateMs(input.peak.confirmedOn);
  const cutoff = dateMs(input.asOfDate);
  if (!input.peak.verified || !input.peak.evidenceId.trim() ||
    ![peak, confirmed, cutoff].every(Number.isFinite) || confirmed < peak ||
    confirmed > cutoff || peak > cutoff || cutoff - peak > 180 * dayMs) {
    return reject("VERIFIED_PRIOR_PEAK_REQUIRED");
  }
  // Explicit convention: exclude the peak day, include each subsequent day once.
  // Needs comparison against the original study implementation before use.
  const observed = exactWindow(input.observed, peak + dayMs, cutoff);
  const forecast = exactWindow(input.forecast, cutoff + dayMs, cutoff + 10 * dayMs);
  if (!observed || !forecast) return reject("CONTIGUOUS_OBSERVED_AND_10_DAY_FORECAST_REQUIRED");
  const accumulated = observed.reduce((sum, row) => sum + pinkBollwormDegreeDays(row.minC, row.maxC), 0);
  if (accumulated >= PBW_PHENOLOGY.researchBand[0]) {
    // Cannot make an early warning for an already attained thermal band.
    return reject("THERMAL_BAND_ALREADY_REACHED");
  }

  let total = accumulated;
  const milestones = { lowerDate: null as string | null, midpointDate: null as string | null, upperDate: null as string | null };
  for (const day of forecast) {
    total += pinkBollwormDegreeDays(day.minC, day.maxC);
    if (!milestones.lowerDate && total >= PBW_PHENOLOGY.researchBand[0]) milestones.lowerDate = day.date;
    if (!milestones.midpointDate && total >= PBW_PHENOLOGY.generationDegreeDays) milestones.midpointDate = day.date;
    if (!milestones.upperDate && total >= PBW_PHENOLOGY.researchBand[1]) milestones.upperDate = day.date;
  }
  return {
    status: "research-estimate" as const, experimental: true as const,
    accumulatedDegreeDays: accumulated, projectedDegreeDays: total, milestones,
    pestRisk: null, probability: null, canIssuePestAlert: false as const,
    interpretation: "Thermal development only: a milestone is not an infestation, population forecast or economic threshold. The 490–510 range is a study generation tolerance, not a confidence interval.",
  };
}
