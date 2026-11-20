import { useEffect, useState } from "react";
import { ref, onValue } from "firebase/database";
import { db } from "./firebase";

export interface LiveSensorData {
  nitrogen: number;
  phosphorus: number;
  potassium: number;
  moisture: number;
  ph: number;
  temperature: number;
  ec: number;
  crop: string;
  fertilizer: string;
  // Optional hardware-generated telemetry timestamp
  timestamp?: number | string;
  updatedAt?: number | string;
  heartbeat?: number;
}

export const DEFAULT_SENSOR_DATA: LiveSensorData = {
  nitrogen: 121,
  phosphorus: 326,
  potassium: 320,
  moisture: 100,
  ph: 7.0,
  temperature: 28,
  ec: 650,
  crop: "Cotton",
  fertilizer: "No Fertilizer Required",
};

export type SensorHealthStatus =
  | "connecting"
  | "live"
  | "stale"
  | "demo"
  | "disconnected"
  | "no_timestamp"
  | "invalid_farm";

export interface SensorHealth {
  status: SensorHealthStatus;
  firebaseConnected: boolean;
  isDemoData: boolean;
  isStale: boolean;
  hasHardwareTimestamp: boolean;
  lastSeen: Date | null;
  errorMessage: string | null;
}

export interface SensorDataHookResult {
  data: LiveSensorData;
  loading: boolean;
  health: SensorHealth;
}

const STALE_THRESHOLD_MS = 5 * 60 * 1000; // 5 minutes

const FARM_SENSOR_MAP: Record<string, string> = {
  mauli: "sensorData",
  sarvadnya: "sensorData",
  kranti: "sensorData",
};

export function useSensorData(farmId?: string): SensorDataHookResult {
  const [data, setData] = useState<LiveSensorData>(DEFAULT_SENSOR_DATA);
  const [loading, setLoading] = useState(true);
  const [firebaseConnected, setFirebaseConnected] = useState(false);
  const [isDemoData, setIsDemoData] = useState(true);
  const [hasHardwareTimestamp, setHasHardwareTimestamp] = useState(false);
  const [lastSeen, setLastSeen] = useState<Date | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [now, setNow] = useState<number>(Date.now());

  const resolvedPath = farmId ? FARM_SENSOR_MAP[farmId] : null;

  // Timer to re-evaluate staleness every 10s
  useEffect(() => {
    const timer = setInterval(() => {
      setNow(Date.now());
    }, 10000);
    return () => clearInterval(timer);
  }, []);

  // Firebase connection state listener (.info/connected)
  useEffect(() => {
    const connectedRef = ref(db, ".info/connected");
    const unsubscribe = onValue(
      connectedRef,
      (snap) => {
        const connected = snap.val() === true;
        setFirebaseConnected(connected);
        if (!connected) {
          setErrorMessage("Firebase connection offline");
        } else {
          setErrorMessage(null);
        }
      },
      (err) => {
        setFirebaseConnected(false);
        setErrorMessage(err.message || "Failed to check Firebase connection");
      }
    );
    return () => unsubscribe();
  }, []);

  // Sensor data listener
  useEffect(() => {
    // Immediate reset if path is null or farm unassigned
    if (!resolvedPath) {
      setData(DEFAULT_SENSOR_DATA);
      setIsDemoData(true);
      setHasHardwareTimestamp(false);
      setLastSeen(null);
      setLoading(false);
      return;
    }

    setLoading(true);
    const sensorRef = ref(db, resolvedPath);
    const unsubscribe = onValue(
      sensorRef,
      (snapshot) => {
        const val = snapshot.val();
        if (val && typeof val === "object") {
          setIsDemoData(false);
          setData((prev) => ({
            nitrogen: val.nitrogen ?? prev.nitrogen,
            phosphorus: val.phosphorus ?? prev.phosphorus,
            potassium: val.potassium ?? prev.potassium,
            moisture: val.moisture ?? prev.moisture,
            ph: val.ph ?? prev.ph,
            temperature: val.temperature ?? prev.temperature,
            ec: val.ec ?? prev.ec,
            crop: val.crop ?? prev.crop,
            fertilizer: val.fertilizer ?? prev.fertilizer,
            timestamp: val.timestamp,
            updatedAt: val.updatedAt,
            heartbeat: val.heartbeat,
          }));

          // Parse hardware timestamp if present
          const rawTime = val.timestamp ?? val.updatedAt;
          if (rawTime) {
            setHasHardwareTimestamp(true);
            const parsedTime = typeof rawTime === "number"
              ? new Date(rawTime < 1e11 ? rawTime * 1000 : rawTime)
              : new Date(rawTime);

            if (!isNaN(parsedTime.getTime())) {
              setLastSeen(parsedTime);
            } else {
              setLastSeen(new Date());
            }
          } else {
            setHasHardwareTimestamp(false);
            setLastSeen(new Date());
          }
        } else {
          // Node is empty or missing -> fallback to demo baseline
          setIsDemoData(true);
          setLastSeen(null);
        }
        setLoading(false);
      },
      (err) => {
        setLoading(false);
        setErrorMessage(err.message || "Failed to read sensor data");
      }
    );
    return () => unsubscribe();
  }, [resolvedPath]);

  // Determine health status
  const isStale = lastSeen
    ? now - lastSeen.getTime() > STALE_THRESHOLD_MS
    : false;

  let status: SensorHealthStatus = "connecting";
  if (!resolvedPath) {
    status = "invalid_farm";
  } else if (loading) {
    status = "connecting";
  } else if (!firebaseConnected) {
    status = "disconnected";
  } else if (isDemoData) {
    status = "demo";
  } else if (isStale) {
    status = "stale";
  } else if (!hasHardwareTimestamp) {
    status = "no_timestamp";
  } else {
    status = "live";
  }

  return {
    data,
    loading,
    health: {
      status,
      firebaseConnected,
      isDemoData,
      isStale,
      hasHardwareTimestamp,
      lastSeen,
      errorMessage,
    },
  };
}

