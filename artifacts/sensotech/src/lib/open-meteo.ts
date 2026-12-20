import { apiFetch } from "@/lib/api-url";

export interface OpenMeteoDailyForecast {
  date: string;
  weatherCode: number | null;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationMm: number | null;
  precipitationProbabilityMax: number | null;
  et0Mm: number | null;
}

export interface OpenMeteoForecast {
  provider: "Open-Meteo" | "MET Norway";
  fetchedAt: string;
  cacheExpiresAt?: string;
  isStale?: boolean;
  location: {
    name: string;
    latitude: number;
    longitude: number;
    timezone: string;
  };
  current: {
    time: string | null;
    temperatureC: number | null;
    apparentTemperatureC: number | null;
    relativeHumidityPercent: number | null;
    precipitationMm: number | null;
    windSpeedKmh: number | null;
    windDirectionDeg: number | null;
    windGustsKmh: number | null;
    cloudCoverPercent: number | null;
    pressureHpa: number | null;
    uvIndex: number | null;
    weatherCode: number | null;
  };
  soilEstimate: {
    time: string | null;
    temperature0cmC: number | null;
    moisture0to1cm: number | null;
  };
  daily: OpenMeteoDailyForecast[];
}

interface PersistedWeatherForecast {
  cachedAt: number;
  expiresAt: number;
  forecast: OpenMeteoForecast;
}

const WEATHER_CACHE_PREFIX = "sensotech-weather-forecast-v2:";
const WEATHER_STALE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const WEATHER_DEFAULT_CACHE_MS = 3 * 60 * 60 * 1000;

function readPersistedForecast(key: string): PersistedWeatherForecast | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PersistedWeatherForecast;
    if (
      !parsed ||
      typeof parsed.cachedAt !== "number" ||
      typeof parsed.expiresAt !== "number" ||
      !parsed.forecast ||
      !Array.isArray(parsed.forecast.daily)
    ) {
      window.localStorage.removeItem(key);
      return null;
    }
    return parsed;
  } catch {
    return null;
  }
}

function persistForecast(key: string, forecast: OpenMeteoForecast): void {
  if (typeof window === "undefined") return;
  const cacheExpiresAt = Date.parse(forecast.cacheExpiresAt ?? "");
  const now = Date.now();
  const persisted: PersistedWeatherForecast = {
    cachedAt: now,
    expiresAt: Number.isFinite(cacheExpiresAt)
      ? Math.max(cacheExpiresAt, now + 60_000)
      : now + WEATHER_DEFAULT_CACHE_MS,
    forecast: { ...forecast, isStale: false },
  };
  try {
    window.localStorage.setItem(key, JSON.stringify(persisted));
  } catch {
    // Weather remains usable when browser storage is unavailable or full.
  }
}

async function fetchForecast(query: URLSearchParams): Promise<OpenMeteoForecast> {
  const cacheKey = WEATHER_CACHE_PREFIX + query.toString();
  const cached = readPersistedForecast(cacheKey);
  const now = Date.now();

  if (cached && cached.expiresAt > now) {
    return { ...cached.forecast, isStale: false };
  }

  try {
    const response = await apiFetch("/api/weather/forecast?" + query.toString());
    const payload = (await response.json().catch(() => ({}))) as {
      forecast?: OpenMeteoForecast;
      error?: string;
    };
    if (!response.ok || !payload.forecast) {
      throw new Error(payload.error || "Weather forecast is temporarily unavailable.");
    }
    persistForecast(cacheKey, payload.forecast);
    return { ...payload.forecast, isStale: false };
  } catch (error) {
    if (cached && now - cached.cachedAt <= WEATHER_STALE_MAX_AGE_MS) {
      return { ...cached.forecast, isStale: true };
    }
    throw error;
  }
}

export function getOpenMeteoForecastForLocation(
  location: string,
  forecastDays = 5,
): Promise<OpenMeteoForecast> {
  const query = new URLSearchParams({
    location,
    forecastDays: String(forecastDays),
  });
  return fetchForecast(query);
}

export function getOpenMeteoForecastForCoordinates(
  latitude: number,
  longitude: number,
  forecastDays = 5,
): Promise<OpenMeteoForecast> {
  const query = new URLSearchParams({
    latitude: String(latitude),
    longitude: String(longitude),
    forecastDays: String(forecastDays),
  });
  return fetchForecast(query);
}

export function formatWeatherNumber(value: number | null, suffix: string): string {
  return value === null || !Number.isFinite(value)
    ? "—"
    : Math.round(value * 10) / 10 + suffix;
}
