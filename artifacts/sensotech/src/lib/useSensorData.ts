import { useEffect, useState } from "react";
import { useAuth } from "@clerk/react";
import { apiFetch } from "./api-url";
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

const DEMO_VALUES: LiveSensorData = {
  nitrogen: 121,
  phosphorus: 326,
  potassium: 320,
  moisture: 58,
  ph: 7.0,
  temperature: 28,
  ec: 650,
  salinity: 320,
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

function emptyState(
  status: SensorFeedStatus,
  message: string,
): SensorDataState {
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

function demoState(message: string): SensorDataState {
  return {
    data: DEMO_VALUES,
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

export function useSensorData(farmId: string, allowLegacyMauliFeed = false) {
  const { userId } = useAuth();
  const key = "sensotech:sensor:" + userId + ":" + farmId;
  const [selection, select] = useState<{ key: string; id: string } | null>(
    null,
  );
  function savedId() {
    try {
      return localStorage.getItem(key) ?? "";
    } catch {
      return "";
    }
  }
  const id = selection?.key === key ? selection.id : savedId();
  const sensorId = /^\d{3,12}$/.test(id) ? id : "";
  const scope = key + ":" + sensorId + ":" + allowLegacyMauliFeed;
  const [feed, update] = useState<{
    scope: string;
    value: SensorDataState;
  } | null>(null);
  const state =
    feed?.scope === scope
      ? feed.value
      : emptyState("loading", "Checking sensor…");

  async function pair(code: string) {
    if (!userId || !/^SENSOTECH:1:\d{3,12}:[\w-]{32}$/.test(code))
      return "invalid";
    const response = await apiFetch("/api/sensors/pair", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, farmId }),
      signal: AbortSignal.timeout(20000),
    });
    if (response.status === 403) return "denied";
    if (!response.ok) throw Error("Pairing unavailable");
    const { id } = await response.json();
    if (id !== code.split(":")[2]) throw Error("Sensor mismatch");
    try {
      localStorage.setItem(key, id);
    } catch {
      /* Session only */
    }
    select({ key, id });
    return "ok";
  }

  useEffect(() => {
    let active = true;
    const setState = (value: SensorDataState) => {
      if (active) update({ scope, value });
    };
    function consume(raw: Record<string, unknown>) {
      const data: LiveSensorData = {
        nitrogen: readNumber(raw.nitrogen),
        phosphorus: readNumber(raw.phosphorus),
        potassium: readNumber(raw.potassium),
        moisture: readNumber(raw.moisture),
        ph: readNumber(raw.ph),
        temperature: readNumber(raw.temperature),
        ec: readNumber(raw.ec),
        salinity: readNumber(
          raw.salinity ??
            raw.saltinity ??
            raw.soilSalinity ??
            raw.soil_salinity,
        ),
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
      const hasCompleteReadings = numericReadings.every(
        (value) => value !== null,
      );

      if (!hasAnyReading) {
        setState(emptyState("no-data", "Waiting for valid readings."));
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
          message:
            "Readings exist, but the sensor update time is missing. They are not treated as live.",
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
          ? "Sensor readings are recent."
          : "The last sensor update is older than 15 minutes. Refresh the device before using it for advice.",
      });
    }
    if (sensorId) {
      let timer: ReturnType<typeof setTimeout>;
      async function poll() {
        try {
          const response = await apiFetch(
            "/api/sensors/" +
              sensorId +
              "?farmId=" +
              encodeURIComponent(farmId),
            { signal: AbortSignal.timeout(20000) },
          );
          if (!response.ok) throw Error();
          const result = await response.json();
          if (result.id !== sensorId) throw Error();
          if (!result.reading)
            setState(
              emptyState("no-data", "Waiting for the first sensor reading."),
            );
          else consume({ ...result.reading, receivedAt: result.receivedAt });
        } catch {
          setState(emptyState("error", "Sensor unavailable. Retrying…"));
        } finally {
          if (active) timer = setTimeout(poll, 30000);
        }
      }
      void poll();
      return () => {
        active = false;
        clearTimeout(timer);
      };
    }
    if (farmId !== "mauli" || !allowLegacyMauliFeed) {
      setState(
        demoState("Demo readings only. Scan your sensor QR to connect."),
      );
      return;
    }

    setState(
      demoState(
        "Temporary demo values are shown until the first real Mauli sensor reading arrives.",
      ),
    );

    const sensorRef = ref(db, "sensorData");
    const unsubscribe = onValue(
      sensorRef,
      (snapshot) => {
        if (!active) return;

        if (!snapshot.exists()) {
          setState(
            demoState(
              "No real reading has arrived yet. Temporary demo values are shown; they will disappear automatically when the sensor sends real data.",
            ),
          );
          return;
        }

        const raw = snapshot.val() as Record<string, unknown> | null;
        if (!raw || typeof raw !== "object") {
          setState(
            demoState(
              "The sensor feed is empty. Temporary demo values are shown until a real reading arrives.",
            ),
          );
          return;
        }

        const reportedFarmId =
          readText(raw.farmId) ??
          readText(raw.farm_id) ??
          readText(raw.assignedFarmId);

        if (
          reportedFarmId &&
          normalizeFarmId(reportedFarmId) !== normalizeFarmId(farmId)
        ) {
          setState(
            emptyState(
              "farm-mismatch",
              "The connected sensor identifies a different farm. These readings are hidden.",
            ),
          );
          return;
        }

        consume(raw);
      },
      () => {
        if (active) {
          setState(
            demoState(
              "Sensor connection is unavailable. Showing clearly labelled temporary demo values until real readings arrive.",
            ),
          );
        }
      },
    );

    return () => {
      active = false;
      unsubscribe();
    };
  }, [farmId, allowLegacyMauliFeed, scope, sensorId]);

  return { ...state, sensorId, pair };
}
