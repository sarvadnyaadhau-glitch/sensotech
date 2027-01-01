// A repeatability check only; field calibration and laboratory accuracy are separate.
export const SENSOR_STABILITY_WINDOW_MS = 120_000;
export const SENSOR_STABILITY_SAMPLE_COUNT = 3;
export const MAX_STABILITY_FUTURE_MS = 5_000;

export const SENSOR_STABILITY_FIELDS = [
  "moisture", "ph", "temperature", "ec", "nitrogen", "phosphorus", "potassium", "salinity",
] as const;

export type SensorStabilityField = (typeof SENSOR_STABILITY_FIELDS)[number];
export type SensorStabilityValues = Record<SensorStabilityField, number | null>;
export type StableSensorFields = Partial<Record<SensorStabilityField, boolean>>;
export type StabilitySample = { timestamp: number; data: SensorStabilityValues };

// Provisional repeatability thresholds in the dashboard's raw display units.
// These are not manufacturer accuracy specifications or agronomic limits.
const LIMITS: Record<SensorStabilityField, { absolute: number; relative?: number; min: number; max?: number }> = {
  moisture: { absolute: 2, min: 0, max: 100 },
  ph: { absolute: 0.1, min: 0, max: 14 },
  temperature: { absolute: 0.5, min: -40, max: 85 },
  ec: { absolute: 10, relative: 0.02, min: 0 },
  nitrogen: { absolute: 2, relative: 0.02, min: 0 },
  phosphorus: { absolute: 2, relative: 0.02, min: 0 },
  potassium: { absolute: 2, relative: 0.02, min: 0 },
  salinity: { absolute: 2, relative: 0.02, min: 0 },
};

export function appendStabilitySample(
  previous: StabilitySample[],
  sample: StabilitySample,
  now: number,
): StabilitySample[] {
  if (!Number.isFinite(sample.timestamp) || sample.timestamp > now + MAX_STABILITY_FUTURE_MS ||
      sample.timestamp <= now - SENSOR_STABILITY_WINDOW_MS) return [];
  const recent = previous.filter((item) => item.timestamp > now - SENSOR_STABILITY_WINDOW_MS);
  const last = recent[recent.length - 1];
  if (last && sample.timestamp === last.timestamp) {
    // Firebase can replay snapshots or update individual fields with an unchanged timestamp.
    // A replay never counts as another sample; a conflicting replay restarts the check.
    return SENSOR_STABILITY_FIELDS.every((field) => last.data[field] === sample.data[field])
      ? recent : [sample];
  }
  if (last && sample.timestamp < last.timestamp) return [sample];
  return [...recent, sample].slice(-SENSOR_STABILITY_SAMPLE_COUNT);
}

export function getStableSensorFields(samples: StabilitySample[], now: number): StableSensorFields {
  const recent = samples.filter((item) => item.timestamp > now - SENSOR_STABILITY_WINDOW_MS &&
    item.timestamp <= now + MAX_STABILITY_FUTURE_MS).slice(-SENSOR_STABILITY_SAMPLE_COUNT);
  if (recent.length !== SENSOR_STABILITY_SAMPLE_COUNT ||
      recent.some((item, index) => index > 0 && item.timestamp <= recent[index - 1].timestamp)) return {};

  const stable: StableSensorFields = {};
  for (const field of SENSOR_STABILITY_FIELDS) {
    const limit = LIMITS[field];
    const values = recent.map((item) => item.data[field]);
    if (!values.every((value): value is number =>
      value !== null && Number.isFinite(value) && value >= limit.min &&
      (limit.max === undefined || value <= limit.max))) continue;
    const min = Math.min(...values);
    const max = Math.max(...values);
    const tolerance = Math.max(limit.absolute, Math.abs(min) * (limit.relative ?? 0));
    if (max - min <= tolerance + 1e-9) stable[field] = true;
  }
  return stable;
}
