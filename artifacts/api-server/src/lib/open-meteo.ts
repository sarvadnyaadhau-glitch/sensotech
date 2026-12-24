export interface OpenMeteoDailyForecast {
  date: string;
  weatherCode: number | null;
  temperatureMaxC: number | null;
  temperatureMinC: number | null;
  precipitationMm: number | null;
  precipitationProbabilityMax: number | null;
  relativeHumidityMaxPercent: number | null;
  relativeHumidityMinPercent: number | null;
  windSpeedMaxKmh: number | null;
  sunshineDurationSeconds: number | null;
  precipitationHours: number | null;
  et0Mm: number | null;
}

export interface OpenMeteoForecast {
  provider: "Open-Meteo" | "MET Norway";
  fetchedAt: string;
  cacheExpiresAt?: string;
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
    relative_humidity_2m_max?: number[];
    relative_humidity_2m_min?: number[];
    wind_speed_10m_max?: number[];
    sunshine_duration?: number[];
    precipitation_hours?: number[];
    et0_fao_evapotranspiration?: number[];
  };
}

const FORECAST_CACHE_TTL_MS = 3 * 60 * 60 * 1000;
const MET_NORWAY_MIN_CACHE_MS = 3 * 60 * 60 * 1000;
const GEOCODE_CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const forecastCache = new Map<string, { expiresAt: number; value: OpenMeteoForecast }>();
const geocodeCache = new Map<string, {
  expiresAt: number;
  value: { name: string; latitude: number; longitude: number; timezone: string };
}>();

function numberOrNull(value: unknown): number | null {
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}


interface MetNoTimePeriod {
  summary?: { symbol_code?: string };
  details?: {
    precipitation_amount?: number;
    probability_of_precipitation?: number;
    ultraviolet_index_clear_sky_max?: number;
  };
}

interface MetNoTimeStep {
  time?: string;
  data?: {
    instant?: {
      details?: {
        air_temperature?: number;
        apparent_air_temperature?: number;
        relative_humidity?: number;
        wind_speed?: number;
        wind_from_direction?: number;
        wind_speed_of_gust?: number;
        cloud_area_fraction?: number;
        air_pressure_at_sea_level?: number;
      };
    };
    next_1_hours?: MetNoTimePeriod;
    next_6_hours?: MetNoTimePeriod;
    next_12_hours?: MetNoTimePeriod;
  };
}

interface MetNoResponse {
  properties?: {
    meta?: { updated_at?: string };
    timeseries?: MetNoTimeStep[];
  };
}

const metNoFallbackCache = new Map<string, {
  expiresAt: number;
  lastModified: string | null;
  value: OpenMeteoForecast;
}>();
const metNoFallbackInFlight = new Map<string, Promise<OpenMeteoForecast>>();

function metNoSymbolToWmoCode(symbol?: string): number | null {
  if (!symbol) return null;
  const value = symbol.toLowerCase();
  if (value.startsWith("clearsky")) return 0;
  if (value.startsWith("fair")) return 1;
  if (value.startsWith("partlycloudy")) return 2;
  if (value === "cloudy") return 3;
  if (value === "fog") return 45;
  if (value.includes("thunder")) return 95;
  if (value.includes("snow")) return value.includes("heavy") ? 75 : 71;
  if (value.includes("sleet")) return 66;
  if (value.includes("heavyrain")) return 65;
  if (value.includes("rainshowers")) return 80;
  if (value.includes("lightrain")) return 51;
  if (value.includes("rain")) return 61;
  return null;
}

function localDateKey(timestamp: string, timezone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date(timestamp));
  const values = Object.fromEntries(parts.map((part) => [part.type, part.value]));
  return values.year + "-" + values.month + "-" + values.day;
}

function addLocalCalendarDays(date: string, days: number): string {
  const [year, month, day] = date.split("-").map(Number);
  return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

function localMidnightTimestamp(date: string, timezone: string): number {
  const [year, month, day] = date.split("-").map(Number);
  const targetWallClockAsUtc = Date.UTC(year, month - 1, day);
  const formatter = new Intl.DateTimeFormat("en-GB", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  });

  // Convert local midnight to UTC by correcting the timezone offset iteratively.
  let guess = targetWallClockAsUtc;
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const values = Object.fromEntries(
      formatter.formatToParts(new Date(guess)).map((part) => [part.type, part.value]),
    );
    const observedWallClockAsUtc = Date.UTC(
      Number(values.year),
      Number(values.month) - 1,
      Number(values.day),
      Number(values.hour),
      Number(values.minute),
      Number(values.second),
    );
    const nextGuess = targetWallClockAsUtc - (observedWallClockAsUtc - guess);
    if (nextGuess === guess) return guess;
    guess = nextGuess;
  }
  return guess;
}

async function fetchMetNorwayForecast(
  latitude: number,
  longitude: number,
  forecastDays: number,
  locationName: string,
  timezone: string,
): Promise<OpenMeteoForecast> {
  const roundedLatitude = Number(latitude.toFixed(4));
  const roundedLongitude = Number(longitude.toFixed(4));
  const resolvedTimezone = timezone && timezone !== "auto" ? timezone : "Asia/Kolkata";
  const cacheKey = roundedLatitude.toFixed(4) + ":" + roundedLongitude.toFixed(4) + ":" + forecastDays;
  const cached = metNoFallbackCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      ...cached.value,
      location: { ...cached.value.location, name: locationName, timezone: resolvedTimezone },
    };
  }

  const existing = metNoFallbackInFlight.get(cacheKey);
  if (existing) {
    const value = await existing;
    return { ...value, location: { ...value.location, name: locationName, timezone: resolvedTimezone } };
  }

  const request = (async (): Promise<OpenMeteoForecast> => {
    const url = new URL("https://api.met.no/weatherapi/locationforecast/2.0/compact");
    url.searchParams.set("lat", String(roundedLatitude));
    url.searchParams.set("lon", String(roundedLongitude));

    const headers: Record<string, string> = {
      "User-Agent": "SENSOTECH/1.0 (https://github.com/sarvadnyaadhau-glitch/sensotech)",
      Accept: "application/json",
    };
    if (cached?.lastModified) headers["If-Modified-Since"] = cached.lastModified;

    const response = await fetch(url, {
      headers,
      signal: AbortSignal.timeout(10_000),
    });
    const now = Date.now();
    const header = (name: string) => response.headers?.get?.(name) ?? null;
    const upstreamExpiry = Date.parse(header("expires") ?? "");
    const expiresAt = Math.max(
      now + MET_NORWAY_MIN_CACHE_MS,
      Number.isFinite(upstreamExpiry) ? upstreamExpiry : 0,
    );

    if (response.status === 304 && cached) {
      const refreshed = {
        ...cached,
        expiresAt,
      };
      metNoFallbackCache.set(cacheKey, refreshed);
      return {
        ...cached.value,
        cacheExpiresAt: new Date(expiresAt).toISOString(),
        location: { ...cached.value.location, name: locationName, timezone: resolvedTimezone },
      };
    }

    if (!response.ok) {
      const body = (await response.text().catch(() => ""))
        .replace(/\s+/g, " ")
        .slice(0, 400);
      throw new Error("MET_NORWAY_FAILED: HTTP " + response.status + "; " + (body || "empty response body"));
    }

    const payload = (await response.json()) as MetNoResponse;
    const timeseries = payload.properties?.timeseries ?? [];
    if (!timeseries.length) throw new Error("MET_NORWAY_EMPTY_FORECAST");

    const currentStep = timeseries[0];
    const currentDetails = currentStep.data?.instant?.details ?? {};
    const currentPeriod =
      currentStep.data?.next_1_hours ??
      currentStep.data?.next_6_hours ??
      currentStep.data?.next_12_hours;
    const currentSymbol = currentPeriod?.summary?.symbol_code;

    type DailyAccumulator = {
      date: string;
      min: number | null;
      max: number | null;
      precipitation: number | null;
      precipitationProbability: number | null;
      humidityMin: number | null;
      humidityMax: number | null;
      windSpeedMaxKmh: number | null;
      weatherCode: number | null;
      weatherCodeDistance: number;
    };
    const dailyByDate = new Map<string, DailyAccumulator>();
    const getDay = (date: string): DailyAccumulator => {
      let day = dailyByDate.get(date);
      if (!day) {
        day = {
          date,
          min: null,
          max: null,
          precipitation: null,
          precipitationProbability: null,
          humidityMin: null,
          humidityMax: null,
          windSpeedMaxKmh: null,
          weatherCode: null,
          weatherCodeDistance: Number.POSITIVE_INFINITY,
        };
        dailyByDate.set(date, day);
      }
      return day;
    };

    for (const step of timeseries) {
      if (!step.time || !step.data?.instant?.details) continue;
      const date = localDateKey(step.time, resolvedTimezone);
      const day = getDay(date);

      const humidity = numberOrNull(step.data.instant.details.relative_humidity);
      if (humidity !== null) {
        day.humidityMin = day.humidityMin === null ? humidity : Math.min(day.humidityMin, humidity);
        day.humidityMax = day.humidityMax === null ? humidity : Math.max(day.humidityMax, humidity);
      }
      const windSpeed = numberOrNull(step.data.instant.details.wind_speed);
      if (windSpeed !== null) {
        const windSpeedKmh = windSpeed * 3.6;
        day.windSpeedMaxKmh = day.windSpeedMaxKmh === null
          ? windSpeedKmh
          : Math.max(day.windSpeedMaxKmh, windSpeedKmh);
      }

      const temperature = numberOrNull(step.data.instant.details.air_temperature);
      if (temperature !== null) {
        day.min = day.min === null ? temperature : Math.min(day.min, temperature);
        day.max = day.max === null ? temperature : Math.max(day.max, temperature);
      }

      // MET Norway may publish multiple overlapping summaries at one timestamp.
      // Prefer the shortest available interval, which matches the timeseries resolution.
      const selectedPeriod = step.data.next_1_hours
        ? { hours: 1, value: step.data.next_1_hours }
        : step.data.next_6_hours
          ? { hours: 6, value: step.data.next_6_hours }
          : step.data.next_12_hours
            ? { hours: 12, value: step.data.next_12_hours }
            : null;
      const period = selectedPeriod?.value;
      if (selectedPeriod && period) {
        const precipitation = numberOrNull(period.details?.precipitation_amount);
        const probability = numberOrNull(period.details?.probability_of_precipitation);
        const intervalStart = Date.parse(step.time);
        const intervalDurationMs = selectedPeriod.hours * 60 * 60 * 1000;
        const intervalEnd = intervalStart + intervalDurationMs;
        let cursor = intervalStart;

        // Period totals can cross local midnight. Allocate each interval to the
        // affected local dates by elapsed-time overlap instead of assigning all
        // rainfall to the date on which the interval starts.
        while (cursor < intervalEnd) {
          const intervalDate = localDateKey(new Date(cursor).toISOString(), resolvedTimezone);
          const nextDate = addLocalCalendarDays(intervalDate, 1);
          const nextMidnight = localMidnightTimestamp(nextDate, resolvedTimezone);
          const segmentEnd = Math.min(
            intervalEnd,
            nextMidnight > cursor ? nextMidnight : intervalEnd,
          );
          const overlapRatio = (segmentEnd - cursor) / intervalDurationMs;
          const intervalDay = getDay(intervalDate);

          if (precipitation !== null) {
            intervalDay.precipitation =
              (intervalDay.precipitation ?? 0) + precipitation * overlapRatio;
          }
          if (probability !== null) {
            intervalDay.precipitationProbability =
              intervalDay.precipitationProbability === null
                ? probability
                : Math.max(intervalDay.precipitationProbability, probability);
          }
          cursor = segmentEnd;
        }
      }

      // The provider's symbol summarizes its forecast interval; cloud_area_fraction
      // above remains an instantaneous model value and must not override that symbol.
      const code = metNoSymbolToWmoCode(period?.summary?.symbol_code);
      if (code !== null) {
        const hour = Number(
          new Intl.DateTimeFormat("en-GB", {
            timeZone: resolvedTimezone,
            hour: "2-digit",
            hourCycle: "h23",
          }).format(new Date(step.time)),
        );
        const distance = Math.abs(hour - 12);
        if (distance < day.weatherCodeDistance) {
          day.weatherCode = code;
          day.weatherCodeDistance = distance;
        }
      }
    }

    const daily: OpenMeteoDailyForecast[] = [...dailyByDate.values()]
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(0, forecastDays)
      .map((day) => ({
        date: day.date,
        weatherCode: day.weatherCode,
        temperatureMaxC: day.max,
        temperatureMinC: day.min,
        precipitationMm: day.precipitation,
        precipitationProbabilityMax: day.precipitationProbability,
        relativeHumidityMaxPercent: day.humidityMax,
        relativeHumidityMinPercent: day.humidityMin,
        windSpeedMaxKmh: day.windSpeedMaxKmh,
        sunshineDurationSeconds: null,
        precipitationHours: null,
        et0Mm: null,
      }));

    if (!daily.length) throw new Error("MET_NORWAY_EMPTY_DAILY_FORECAST");

    const fetchedAt = new Date(now).toISOString();
    const result: OpenMeteoForecast = {
      provider: "MET Norway",
      fetchedAt,
      cacheExpiresAt: new Date(expiresAt).toISOString(),
      location: {
        name: locationName,
        latitude,
        longitude,
        timezone: resolvedTimezone,
      },
      current: {
        time: currentStep.time ?? null,
        temperatureC: numberOrNull(currentDetails.air_temperature),
        apparentTemperatureC: numberOrNull(currentDetails.apparent_air_temperature),
        relativeHumidityPercent: numberOrNull(currentDetails.relative_humidity),
        precipitationMm: null,
        windSpeedKmh: numberOrNull(currentDetails.wind_speed) === null
          ? null
          : (numberOrNull(currentDetails.wind_speed) as number) * 3.6,
        windDirectionDeg: numberOrNull(currentDetails.wind_from_direction),
        windGustsKmh: numberOrNull(currentDetails.wind_speed_of_gust) === null
          ? null
          : (numberOrNull(currentDetails.wind_speed_of_gust) as number) * 3.6,
        cloudCoverPercent: numberOrNull(currentDetails.cloud_area_fraction),
        pressureHpa: numberOrNull(currentDetails.air_pressure_at_sea_level),
        uvIndex: numberOrNull(currentPeriod?.details?.ultraviolet_index_clear_sky_max),
        weatherCode: metNoSymbolToWmoCode(currentSymbol),
      },
      soilEstimate: {
        time: null,
        temperature0cmC: null,
        moisture0to1cm: null,
      },
      daily,
    };

    metNoFallbackCache.set(cacheKey, {
      expiresAt,
      lastModified: header("last-modified"),
      value: result,
    });
    return result;
  })();

  metNoFallbackInFlight.set(cacheKey, request);
  try {
    return await request;
  } finally {
    metNoFallbackInFlight.delete(cacheKey);
  }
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
      .replace(/\s+/g, " ")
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
  locationTimezone = "Asia/Kolkata",
): Promise<OpenMeteoForecast> {
  validateCoordinates(latitude, longitude);
  if (!Number.isInteger(forecastDays) || forecastDays < 3 || forecastDays > 11) {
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
      "relative_humidity_2m_max",
      "relative_humidity_2m_min",
      "wind_speed_10m_max",
      "sunshine_duration",
      "precipitation_hours",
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
      .replace(/\s+/g, " ")
      .slice(0, 500);
    if (response.status === 429) {
      try {
        const fallback = await fetchMetNorwayForecast(
          latitude,
          longitude,
          forecastDays,
          locationName,
          locationTimezone || "Asia/Kolkata",
        );
        const fallbackExpiry = Date.parse(fallback.cacheExpiresAt ?? "");
        forecastCache.set(cacheKey, {
          expiresAt: Number.isFinite(fallbackExpiry)
            ? fallbackExpiry
            : Date.now() + MET_NORWAY_MIN_CACHE_MS,
          value: fallback,
        });
        return fallback;
      } catch (fallbackError) {
        const fallbackMessage =
          fallbackError instanceof Error ? fallbackError.message : String(fallbackError);
        throw new Error(
          `OPEN_METEO_FORECAST_FAILED: HTTP 429; MET_NO_FALLBACK_FAILED: ${fallbackMessage}`,
        );
      }
    }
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
    cacheExpiresAt: new Date(Date.now() + FORECAST_CACHE_TTL_MS).toISOString(),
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
      relativeHumidityMaxPercent: numberOrNull(daily.relative_humidity_2m_max?.[index]),
      relativeHumidityMinPercent: numberOrNull(daily.relative_humidity_2m_min?.[index]),
      windSpeedMaxKmh: numberOrNull(daily.wind_speed_10m_max?.[index]),
      sunshineDurationSeconds: numberOrNull(daily.sunshine_duration?.[index]),
      precipitationHours: numberOrNull(daily.precipitation_hours?.[index]),
      et0Mm: numberOrNull(daily.et0_fao_evapotranspiration?.[index]),
    })),
  };

  forecastCache.set(cacheKey, {
    expiresAt: Date.parse(result.cacheExpiresAt ?? "") || Date.now() + FORECAST_CACHE_TTL_MS,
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
    place.timezone,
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
    forecast.provider + " model forecast for " + forecast.location.name + ":",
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
    ...(forecast.provider === "MET Norway"
      ? [
          "MET Norway daily rainfall is estimated from forecast intervals. When an interval crosses local midnight, its total is allocated across affected dates by elapsed-time overlap; this estimates daily distribution and is not a rain-gauge reading.",
        ]
      : []),
  ].join("\n");
}
