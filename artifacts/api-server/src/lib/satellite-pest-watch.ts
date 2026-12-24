export const SATELLITE_PEST_WATCH_LAYER_IDS = [
  "true-color",
  "ndvi",
  "ndre",
  "ndmi",
  "vh-backscatter",
] as const;

export interface SatellitePestWatchWindow {
  id: "baseline" | "recent";
  label: string;
  from: string;
  to: string;
}

function parseIsoDate(value: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw new Error("SATELLITE_PEST_WATCH_INVALID_DATE");
  }
  const timestamp = Date.parse(value + "T00:00:00Z");
  if (!Number.isFinite(timestamp) || new Date(timestamp).toISOString().slice(0, 10) !== value) {
    throw new Error("SATELLITE_PEST_WATCH_INVALID_DATE");
  }
  return timestamp;
}

/**
 * Divides a recent observation period into two adjacent, non-overlapping
 * windows so every selected spectral/radar layer can be compared like-for-like.
 */
export function buildSatellitePestWatchWindows(
  from: string,
  to: string,
): SatellitePestWatchWindow[] {
  const startMs = parseIsoDate(from);
  const endMs = parseIsoDate(to);
  if (endMs < startMs) throw new Error("SATELLITE_PEST_WATCH_INVALID_RANGE");

  const totalDays = Math.floor((endMs - startMs) / 86_400_000) + 1;
  if (totalDays < 14 || totalDays > 60) {
    throw new Error("SATELLITE_PEST_WATCH_RANGE_MUST_BE_14_TO_60_DAYS");
  }

  const baselineDays = Math.floor(totalDays / 2);
  const recentStart = new Date(startMs + baselineDays * 86_400_000).toISOString().slice(0, 10);
  const baselineEnd = new Date(Date.parse(recentStart + "T00:00:00Z") - 86_400_000)
    .toISOString()
    .slice(0, 10);

  return [
    { id: "baseline", label: "Earlier baseline composite", from, to: baselineEnd },
    { id: "recent", label: "Recent composite", from: recentStart, to },
  ];
}

/** Counts only same-layer baseline/recent pairs, never unmatched images or duplicates. */
export function getCompletePestWatchPairs(imageIds: readonly string[]) {
  const ids = new Set(imageIds);
  return SATELLITE_PEST_WATCH_LAYER_IDS.filter(
    (layer) => ids.has("baseline-" + layer) && ids.has("recent-" + layer),
  );
}
