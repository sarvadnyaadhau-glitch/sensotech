import { useEffect, useState } from "react";
import { onValue, ref } from "firebase/database";
import { db } from "./firebase";

export interface LiveSensorData {
  nitrogen: number | null;
  phosphorus: number | null;
  potassium: number | null;
  moisture: number | null;
  ph: number | null;
  temperature: number | null;
  ec: number | null;
  salinity: number | null;
  crop: string | null;
  fertilizer: string | null;
}

export type SensorFeedStatus =
  | "loading"
  | "demo"
  | "live"
  | "stale"
  | "timestamp-unknown"
  | "no-data"
  | "unassigned"
  | "farm-mismatch"
  | "error";

export interface SensorDataState {
  data: LiveSensorData;
  loading: boolean;
  status: SensorFeedStatus;
  hasAnyReading: boolean;
  hasCompleteReadings: boolean;
  isFresh: boolean;
  isDemoFallback: boolean;
  lastUpdatedAt: Date | null;
  message: string;
}

const EMPTY_SENSOR_DATA: LiveSensorData = {
  nitrogen: null,
  phosphorus: null,
  potassium: null,
  moisture: null,
  ph: null,
  temperature: null,
  ec: null,
  salinity: null,
  crop: null,
  fertilizer: null,
};

const MAULI_DEMO_VALUES: LiveSensorData = {
  nitrogen: 121,
  phosphorus: 326,
  potassium: 320,
  moisture: 58,
  ph: 7.0,
  temperature: 28,
  ec: 650,
  salinity: null,
  crop: null,
  fertilizer: null,
};

const SENSOR_MAX_AGE_MS = 15 * 60 * 1000;
const FUTURE_CLOCK_TOLERANCE_MS = 5 * 60 * 1000;

function readNumber(value: unknown): number | null {
  if (typeof value !== "number" && typeof value !== "string") return null;
  if (typeof value === "string" && value.trim() === "") return null;
  const number = Number(value);
  return Number.isFinite(number) ? number : null;
}

function readText(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value.trim() : null;
}

function normalizeFarmId(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_\s-]*farm$/, "")
    .replace(/[_\s-]+/g, "");
}

function readTimestamp(value: unknown): Date | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    const milliseconds = value < 1_000_000_000_000 ? value * 1000 : value;
    const date = new Date(milliseconds);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  if (typeof value === "string" && value.trim()) {
    const numeric = Number(value);
    if (Number.isFinite(numeric)) return readTimestamp(numeric);
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date;
  }

  return null;
}

function emptyState(status: SensorFeedStatus, message: string): SensorDataState {
  return {
    data: EMPTY_SENSOR_DATA,
    loading: status === "loading",
    status,
    hasAnyReading: false,
    hasCompleteReadings: false,
    isFresh: false,
    isDemoFallback: false,
    lastUpdatedAt: null,
    message,
  };
}

function mauliDemoState(message: string): SensorDataState {
  return {
    data: MAULI_DEMO_VALUES,
    loading: false,
    status: "demo",
    hasAnyReading: true,
    hasCompleteReadings: false,
    isFresh: false,
    isDemoFallback: true,
    lastUpdatedAt: null,
    message,
  };
}

/**
 * The current Firebase deployment has one legacy /sensorData feed, not a
 * farm-indexed sensor registry. It is assigned only to the physical Mauli
 * farm in this app. Demo farms must never reuse that device reading.
 *
 * A future multi-farm rollout must replace this allow-list with the actual
 * authenticated farm -> sensor assignment API; do not guess RTDB paths.
 */
export function useSensorData(farmId: string, allowLegacyMauliFeed = false): SensorDataState {
  const [state, setState] = useState<SensorDataState>(() =>
    farmId === "mauli" && allowLegacyMauliFeed
      ? mauliDemoState("Temporary demo values are shown until the first real Mauli sensor reading arrives.")
      : emptyState("loading", "Sensor connection is loading."),
  );

  useEffect(() => {
    let active = true;

    if (farmId !== "mauli" || !allowLegacyMauliFeed) {
      setState(
        emptyState(
          "unassigned",
          "No sensor is assigned to this demo farm. Its readings are not borrowed from another farm.",
        ),
      );
      return () => {
        active = false;
      };
    }

    setState(mauliDemoState("Temporary demo values are shown until the first real Mauli sensor reading arrives."));

    const sensorRef = ref(db, "sensorData");
    const unsubscribe = onValue(
      sensorRef,
      (snapshot) => {
        if (!active) return;

        if (!snapshot.exists()) {
          setState(mauliDemoState("No real reading has arrived yet. Temporary demo values are shown; they will disappear automatically when the sensor sends real data."));
          return;
        }

        const raw = snapshot.val() as Record<string, unknown> | null;
        if (!raw || typeof raw !== "object") {
          setState(mauliDemoState("The sensor feed is empty. Temporary demo values are shown until a real reading arrives."));
          return;
        }

        const reportedFarmId =
          readText(raw.farmId) ??
          readText(raw.farm_id) ??
          readText(raw.assignedFarmId);

        if (reportedFarmId && normalizeFarmId(reportedFarmId) !== normalizeFarmId(farmId)) {
          setState(
            emptyState(
              "farm-mismatch",
              "The connected sensor identifies a different farm. These readings are hidden.",
            ),
          );
          return;
        }

        const data: LiveSensorData = {
          nitrogen: readNumber(raw.nitrogen),
          phosphorus: readNumber(raw.phosphorus),
          potassium: readNumber(raw.potassium),
          moisture: readNumber(raw.moisture),
          ph: readNumber(raw.ph),
          temperature: readNumber(raw.temperature),
          ec: readNumber(raw.ec),
          salinity: readNumber(raw.salinity ?? raw.saltinity ?? raw.soilSalinity ?? raw.soil_salinity),
          crop: readText(raw.crop),
          fertilizer: readText(raw.fertilizer),
        };

        const numericReadings = [
          data.nitrogen,
          data.phosphorus,
          data.potassium,
          data.moisture,
          data.ph,
          data.temperature,
          data.ec,
          data.salinity,
        ];
        const hasAnyReading = numericReadings.some((value) => value !== null);
        const hasCompleteReadings = numericReadings.every((value) => value !== null);

        if (!hasAnyReading) {
          setState(mauliDemoState("No valid numeric reading has arrived yet. Temporary demo values are shown."));
          return;
        }

        const lastUpdatedAt =
          readTimestamp(raw.updatedAt) ??
          readTimestamp(raw.timestamp) ??
          readTimestamp(raw.receivedAt);
        if (!lastUpdatedAt) {
          setState({
            data,
            loading: false,
            status: "timestamp-unknown",
            hasAnyReading,
            hasCompleteReadings,
            isFresh: false,
            isDemoFallback: false,
            lastUpdatedAt: null,
            message: "Readings exist, but the sensor update time is missing. They are not treated as live.",
          });
          return;
        }

        const age = Date.now() - lastUpdatedAt.getTime();
        const isFresh =
          age >= -FUTURE_CLOCK_TOLERANCE_MS && age <= SENSOR_MAX_AGE_MS;

        setState({
          data,
          loading: false,
          status: isFresh ? "live" : "stale",
          hasAnyReading,
          hasCompleteReadings,
          isFresh,
          isDemoFallback: false,
          lastUpdatedAt,
          message: isFresh
            ? "Mauli sensor readings are recent."
            : "The last sensor update is older than 15 minutes. Refresh the device before using it for advice.",
        });
      },
      () => {
        if (active) {
          setState(
            mauliDemoState("Sensor connection is unavailable. Showing clearly labelled temporary demo values until real readings arrive."),
          );
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [farmId, allowLegacyMauliFeed]);

  return state;
}
