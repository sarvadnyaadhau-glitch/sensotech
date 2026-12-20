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

interface GeocodedPlace {
  name?: string;
  admin1?: string;
  country?: string;
  latitude?: number;
  longitude?: number;
  timezone?: string;
}

interface OpenMeteoRawResponse {
  timezone?: string;
  current?: {
    time?: string;
    temperature_2m?: number;
    apparent_temperature?: number;
    relative_humidity_2m?: number;
    precipitation?: number;
    wind_speed_10m?: number;
    wind_direction_10m?: number;
    wind_gusts_10m?: number;
    cloud_cover?: number;
    pressure_msl?: number;
    weather_code?: number;
  };
  hourly?: {
    time?: string[];
    soil_temperature_0cm?: number[];
    soil_moisture_0_to_1cm?: number[];
    uv_index?: number[];
  };
  daily?: {
    time?: string[];
    weather_code?: number[];
    temperature_2m_max?: number[];
    temperature_2m_min?: number[];
    precipitation_sum?: number[];
    precipitation_probability_max?: number[];
    et0_fao_evapotranspiration?: number[];
  };
}

const FORECAST_CACHE_TTL_MS = 15 * 60 * 1000;
const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const forecastCache = new Map<string, { expiresAt: number; value: OpenMeteoForecast }>();
const geocodeCache = new Map<string, {
  expiresAt: number;
  value: { name: string; latitude: number; longitude: number; timezone: string };
}>();

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function getOpenMeteoHosts() {
  const apiKey = process.env.OPEN_METEO_API_KEY?.trim();
  return {
    apiKey,
    forecastHost: apiKey
      ? "https://customer-api.open-meteo.com/v1/forecast"
      : "https://api.open-meteo.com/v1/forecast",
    geocodingHost: apiKey
      ? "https://customer-geocoding-api.open-meteo.com/v1/search"
      : "https://geocoding-api.open-meteo.com/v1/search",
  };
}

function validateCoordinates(latitude: number, longitude: number) {
  if (
    !Number.isFinite(latitude) ||
    !Number.isFinite(longitude) ||
    latitude < -90 ||
    latitude > 90 ||
    longitude < -180 ||
    longitude > 180
  ) {
    throw new Error("OPEN_METEO_INVALID_COORDINATES");
  }
}

export async function geocodeOpenMeteoLocation(location: string): Promise<{
  name: string;
  latitude: number;
  longitude: number;
  timezone: string;
}> {
  const query = location.trim();
  if (!query) throw new Error("OPEN_METEO_LOCATION_REQUIRED");

  const hosts = getOpenMeteoHosts();
  const cacheKey = query.toLowerCase();
  const cached = geocodeCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) return cached.value;

  const url = new URL(hosts.geocodingHost);
  url.searchParams.set("name", query);
  url.searchParams.set("count", "1");
  url.searchParams.set("language", "en");
  url.searchParams.set("format", "json");
  url.searchParams.set("countryCode", "IN");
  if (hosts.apiKey) url.searchParams.set("apikey", hosts.apiKey);

  const response = await fetch(url, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) {
    const upstreamBody = (await response.text().catch(() => ""))
      .replace(/\\s+/g, " ")
      .slice(0, 500);
    throw new Error(
      `OPEN_METEO_GEOCODING_FAILED: HTTP ${response.status}; ${upstreamBody || "empty response body"}`,
    );
  }

  const payload = (await response.json()) as { results?: GeocodedPlace[] };
  const place = payload.results?.[0];
  if (
    !place ||
    !Number.isFinite(place.latitude) ||
    !Number.isFinite(place.longitude)
  ) {
    throw new Error("OPEN_METEO_LOCATION_NOT_FOUND");
  }

  const result = {
    name: [place.name, place.admin1, place.country].filter(Boolean).join(", ") || query,
    latitude: place.latitude as number,
    longitude: place.longitude as number,
    timezone: place.timezone || "auto",
  };
  geocodeCache.set(cacheKey, {
    expiresAt: Date.now() + GEOCODE_CACHE_TTL_MS,
    value: result,
  });
  return result;
}

export async function fetchOpenMeteoForecast(
  latitude: number,
  longitude: number,
  forecastDays = 5,
  locationName = "Farm boundary centre",
): Promise<OpenMeteoForecast> {
  validateCoordinates(latitude, longitude);
  if (!Number.isInteger(forecastDays) || forecastDays < 3 || forecastDays > 7) {
    throw new Error("OPEN_METEO_INVALID_FORECAST_DAYS");
  }

  const hosts = getOpenMeteoHosts();
  const cacheKey = [
    latitude.toFixed(3),
    longitude.toFixed(3),
    String(forecastDays),
  ].join(":");
  const cached = forecastCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...cached.value,
      location: { ...cached.value.location, name: locationName },
    };
  }

  const url = new URL(hosts.forecastHost);
  url.searchParams.set("latitude", String(latitude));
  url.searchParams.set("longitude", String(longitude));
  url.searchParams.set(
    "current",
    [
      "temperature_2m",
      "apparent_temperature",
      "relative_humidity_2m",
      "precipitation",
      "wind_speed_10m",
      "wind_direction_10m",
      "wind_gusts_10m",
      "cloud_cover",
      "pressure_msl",
      "weather_code",
    ].join(","),
  );
  url.searchParams.set(
    "hourly",
    ["soil_temperature_0cm", "soil_moisture_0_to_1cm", "uv_index"].join(","),
  );
  url.searchParams.set(
    "daily",
    [
      "weather_code",
      "temperature_2m_max",
      "temperature_2m_min",
      "precipitation_sum",
      "precipitation_probability_max",
      "et0_fao_evapotranspiration",
    ].join(","),
  );
  url.searchParams.set("forecast_days", String(forecastDays));
  url.searchParams.set("timezone", "auto");
  url.searchParams.set("temperature_unit", "celsius");
  url.searchParams.set("wind_speed_unit", "kmh");
  url.searchParams.set("precipitation_unit", "mm");
  if (hosts.apiKey) url.searchParams.set("apikey", hosts.apiKey);

  const response = await fetch(url, { signal: AbortSignal.timeout(12_000) });
  if (!response.ok) {
    const upstreamBody = (await response.text().catch(() => ""))
      .replace(/\\s+/g, " ")
      .slice(0, 500);
    throw new Error(
      `OPEN_METEO_FORECAST_FAILED: HTTP ${response.status}; ${upstreamBody || "empty response body"}`,
    );
  }

  const raw = (await response.json()) as OpenMeteoRawResponse;
  const current = raw.current ?? {};
  const hourly = raw.hourly ?? {};
  const daily = raw.daily ?? {};
  const currentHour = current.time?.slice(0, 13) ?? "";
  const soilIndex = currentHour
    ? (hourly.time ?? []).findIndex((time) => time.slice(0, 13) === currentHour)
    : -1;
  const dailyDates = daily.time ?? [];

  if (!dailyDates.length) throw new Error("OPEN_METEO_EMPTY_FORECAST");

  const result: OpenMeteoForecast = {
    provider: "Open-Meteo",
    fetchedAt: new Date().toISOString(),
    location: {
      name: locationName,
      latitude,
      longitude,
      timezone: raw.timezone || "auto",
    },
    current: {
      time: current.time ?? null,
      temperatureC: numberOrNull(current.temperature_2m),
      apparentTemperatureC: numberOrNull(current.apparent_temperature),
      relativeHumidityPercent: numberOrNull(current.relative_humidity_2m),
      precipitationMm: numberOrNull(current.precipitation),
      windSpeedKmh: numberOrNull(current.wind_speed_10m),
      windDirectionDeg: numberOrNull(current.wind_direction_10m),
      windGustsKmh: numberOrNull(current.wind_gusts_10m),
      cloudCoverPercent: numberOrNull(current.cloud_cover),
      pressureHpa: numberOrNull(current.pressure_msl),
      uvIndex:
        soilIndex >= 0 ? numberOrNull(hourly.uv_index?.[soilIndex]) : null,
      weatherCode: numberOrNull(current.weather_code),
    },
    soilEstimate: {
      time: soilIndex >= 0 ? (hourly.time?.[soilIndex] ?? null) : null,
      temperature0cmC:
        soilIndex >= 0
          ? numberOrNull(hourly.soil_temperature_0cm?.[soilIndex])
          : null,
      moisture0to1cm:
        soilIndex >= 0
          ? numberOrNull(hourly.soil_moisture_0_to_1cm?.[soilIndex])
          : null,
    },
    daily: dailyDates.map((date, index) => ({
      date,
      weatherCode: numberOrNull(daily.weather_code?.[index]),
      temperatureMaxC: numberOrNull(daily.temperature_2m_max?.[index]),
      temperatureMinC: numberOrNull(daily.temperature_2m_min?.[index]),
      precipitationMm: numberOrNull(daily.precipitation_sum?.[index]),
      precipitationProbabilityMax: numberOrNull(
        daily.precipitation_probability_max?.[index],
      ),
      et0Mm: numberOrNull(daily.et0_fao_evapotranspiration?.[index]),
    })),
  };

  forecastCache.set(cacheKey, {
    expiresAt: Date.now() + FORECAST_CACHE_TTL_MS,
    value: result,
  });
  return result;
}

export async function fetchOpenMeteoForecastForLocation(
  location: string,
  forecastDays = 5,
): Promise<OpenMeteoForecast> {
  const place = await geocodeOpenMeteoLocation(location);
  return fetchOpenMeteoForecast(
    place.latitude,
    place.longitude,
    forecastDays,
    place.name,
  );
}

export function formatOpenMeteoFarmContext(
  forecast: OpenMeteoForecast,
): string {
  const current = forecast.current;
  const soil = forecast.soilEstimate;
  const numberText = (value: number | null, unit: string) =>
    value === null ? "not available" : String(value) + unit;

  const dailyRows = forecast.daily.slice(0, 3).map((day) =>
    [
      day.date,
      "rain " + numberText(day.precipitationMm, " mm"),
      "rain probability " + numberText(day.precipitationProbabilityMax, "%"),
      "temperature " +
        numberText(day.temperatureMinC, "°C") +
        " to " +
        numberText(day.temperatureMaxC, "°C"),
      "reference ET0 " + numberText(day.et0Mm, " mm/day"),
    ].join("; "),
  );

  return [
    "Open-Meteo model forecast for " + forecast.location.name + ":",
    "Current model snapshot: air temperature " +
      numberText(current.temperatureC, "°C") +
      ", apparent temperature " +
      numberText(current.apparentTemperatureC, "°C") +
      ", relative humidity " +
      numberText(current.relativeHumidityPercent, "%") +
      ", precipitation " +
      numberText(current.precipitationMm, " mm") +
      ", wind speed " +
      numberText(current.windSpeedKmh, " km/h") +
      ".",
    "Modelled shallow-soil context at " +
      (soil.time || "an unavailable model timestamp") +
      ": soil temperature at 0 cm " +
      numberText(soil.temperature0cmC, "°C") +
      "; modelled soil moisture at 0–1 cm " +
      numberText(soil.moisture0to1cm, " m³/m³") +
      ". These are gridded model estimates, not field-sensor readings or confirmed root-zone moisture.",
    "Daily forecast for the next days:\n" +
      dailyRows.join("\n"),
    "ET0 is FAO reference evapotranspiration, not actual crop evapotranspiration or a direct irrigation prescription. Crop coefficient and local field checks are required.",
    "Forecast fetched at " +
      forecast.fetchedAt +
      ". Rainfall forecasts are not a guarantee of rain at the farm.",
  ].join("\n");
}
