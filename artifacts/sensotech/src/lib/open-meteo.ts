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
  provider: "Open-Meteo";
  fetchedAt: string;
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

async function fetchForecast(query: URLSearchParams): Promise<OpenMeteoForecast> {
  const response = await apiFetch("/api/weather/forecast?" + query.toString());
  const payload = (await response.json().catch(() => ({}))) as {
    forecast?: OpenMeteoForecast;
    error?: string;
  };
  if (!response.ok || !payload.forecast) {
    throw new Error(payload.error || "Weather forecast is temporarily unavailable.");
  }
  return payload.forecast;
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
