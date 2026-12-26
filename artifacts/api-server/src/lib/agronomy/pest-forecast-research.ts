/** Research only. Never use this module to issue farmer-facing alerts. */
export const PEST_RESEARCH_MODELS = [
  { id: 'pink-bollworm', crop: 'cotton', source: 'https://nriipm.res.in/CPBFS/Method1.aspx', status: 'blocked', needs: ['Authorized trained-model access', 'Exact MAI/SMI definitions and temperature baseline', 'Lead-time validation'] },
  { id: 'girdle-beetle', crop: 'soybean', source: 'https://doi.org/10.54386/jam.v23i2.65', status: 'blocked', needs: ['Training-set normalization parameters for predictors and target', 'Authorized data access', 'Lead-time validation'] },
  { id: 'rhizoctonia-aerial-blight', crop: 'soybean', source: 'https://arccjournals.com/journal/legume-research-an-international-journal/LR-5538', status: 'blocked', needs: ['Verified Model C coefficients and preprocessing', 'Independent temporal validation using archived forecasts', 'Vidarbha validation'] },
  { id: 'tobacco-caterpillar', crop: 'soybean', source: 'https://doi.org/10.54386/jam.v21i1.208', status: 'experimental-weather-screen', needs: ['Prospective Vidarbha validation', 'Independent field observations'] },
] as const;

export type WeatherDay = {
  date: string; // India local calendar date
  kind: 'observed' | 'forecast';
  availableAt: string; // UTC ISO instant at which this version was available
  maxTempC: number;
  minTempC: number;
  morningRhPct: number; // source-defined morning RH, not daily maximum RH
  rainfallMm: number;
};
export type ResearchRun = {
  asOf: string; // UTC ISO instant of decision
  forecastRunAvailableAt: string; // publication time, NOT just initialization
  crop: string;
  state: string;
  season: string; // farmer-reported season
  days: readonly WeatherDay[];
};
export type WeatherScreen = {
  leadDays: 8 | 9 | 10;
  targetDate: string;
  status: 'weather-pattern-match' | 'weather-pattern-not-matched' | 'insufficient-data' | 'out-of-scope';
  reason: string;
  weeklyConditions?: { maxTempMeanC: number; minTempMeanC: number; morningRhMeanPct: number; priorRainfallMm: number };
};

const DAY_MS = 86_400_000;
function instant(value: string): number {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,3})?Z$/.test(value)) return NaN;
  const n = Date.parse(value);
  if (!Number.isFinite(n) || new Date(n).toISOString().slice(0, 10) !== value.slice(0, 10)) return NaN;
  return n;
}
function dateMillis(value: string): number {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return NaN;
  const n = Date.parse(value + 'T00:00:00Z');
  return Number.isFinite(n) && new Date(n).toISOString().slice(0, 10) === value ? n : NaN;
}
function localDate(value: number): string {
  return new Date(value + 330 * 60_000).toISOString().slice(0, 10);
}
function shift(date: string, days: number): string {
  return new Date(dateMillis(date) + days * DAY_MS).toISOString().slice(0, 10);
}
function validDay(row: WeatherDay): boolean {
  return Number.isFinite(dateMillis(row.date)) && Number.isFinite(instant(row.availableAt)) &&
    [row.maxTempC, row.minTempC, row.morningRhPct, row.rainfallMm].every(Number.isFinite) &&
    row.minTempC >= -50 && row.maxTempC <= 60 && row.maxTempC >= row.minTempC &&
    row.morningRhPct >= 0 && row.morningRhPct <= 100 && row.rainfallMm >= 0;
}

/** Based on the Niphad soybean study's weather conditions, not a trained model.
 * Rolling seven-day periods are an explicit unvalidated adaptation of weekly research.
 * A match is not an infestation probability, diagnosis, or spray recommendation.
 */
export function screenSoybeanTobaccoCaterpillar(run: ResearchRun): WeatherScreen[] {
  const asOf = instant(run.asOf);
  const published = instant(run.forecastRunAvailableAt);
  if (!Number.isFinite(asOf)) throw new Error('Invalid decision timestamp');
  const day0 = localDate(asOf);
  const leads = [8, 9, 10] as const;
  const rows = new Map<string, WeatherDay>();
  const duplicates = new Set<string>();
  for (const row of run.days) {
    if (rows.has(row.date)) duplicates.add(row.date);
    rows.set(row.date, row);
  }
  return leads.map((leadDays): WeatherScreen => {
    const targetDate = shift(day0, leadDays);
    const out = { leadDays, targetDate };
    if (run.crop.trim().toLowerCase() !== 'soybean' || run.state.trim().toLowerCase() !== 'maharashtra' || run.season.trim().toLowerCase() !== 'kharif' || !['07','08','09'].includes(targetDate.slice(5, 7))) {
      return { ...out, status: 'out-of-scope', reason: 'Research screen is limited to Maharashtra kharif soybean during July–September; this calendar gate is a conservative research convention.' };
    }
    if (!Number.isFinite(published) || published > asOf || localDate(published) !== day0) {
      return { ...out, status: 'insufficient-data', reason: 'A same-day forecast publication available by the decision time is required.' };
    }
    const window: WeatherDay[] = [];
    // Target week and preceding week: 14 consecutive date-matched daily records.
    for (let offset = -13; offset <= 0; offset++) {
      const date = shift(targetDate, offset);
      const row = rows.get(date);
      if (!row || duplicates.has(date) || !validDay(row) || instant(row.availableAt) > asOf ||
          (date < day0 ? row.kind !== 'observed' || localDate(instant(row.availableAt)) <= date : row.kind !== 'forecast' || instant(row.availableAt) !== published)) {
        return { ...out, status: 'insufficient-data', reason: 'Missing, duplicate, invalid, or unavailable-at-decision daily weather: ' + date };
      }
      window.push(row);
    }
    const prior = window.slice(0, 7);
    const target = window.slice(7);
    const mean = (key: 'maxTempC' | 'minTempC' | 'morningRhPct') => target.reduce((sum, row) => sum + row[key], 0) / 7;
    const weeklyConditions = { maxTempMeanC: mean('maxTempC'), minTempMeanC: mean('minTempC'), morningRhMeanPct: mean('morningRhPct'), priorRainfallMm: prior.reduce((sum, row) => sum + row.rainfallMm, 0) };
    const c = weeklyConditions;
    // Rain > 0 is an explicit screening convention, not a validated rainfall threshold.
    const matches = c.maxTempMeanC >= 26 && c.maxTempMeanC <= 27 && c.minTempMeanC >= 21 && c.minTempMeanC <= 22 && c.morningRhMeanPct > 90 && c.priorRainfallMm > 0;
    return { ...out, weeklyConditions, status: matches ? 'weather-pattern-match' : 'weather-pattern-not-matched', reason: 'Experimental weekly weather-pattern screen only; neither outcome establishes pest presence, absence or probability.' };
  });
}
