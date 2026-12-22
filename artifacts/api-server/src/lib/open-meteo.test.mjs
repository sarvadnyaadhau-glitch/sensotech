import assert from "node:assert/strict";
import test from "node:test";
import {
  fetchOpenMeteoForecast,
  fetchOpenMeteoForecastForLocation,
} from "./open-meteo.ts";

const originalFetch = globalThis.fetch;
const originalApiKey = process.env.OPEN_METEO_API_KEY;

function fixture() {
  return {
    timezone: "Asia/Kolkata",
    current: {
      time: "2026-12-17T16:00",
      temperature_2m: 28.4,
      apparent_temperature: 29.1,
      relative_humidity_2m: 46,
      precipitation: 0,
      wind_speed_10m: 12.5,
      wind_direction_10m: 225,
      wind_gusts_10m: 21.4,
      cloud_cover: 18,
      pressure_msl: 1012.6,
      weather_code: 1,
    },
    hourly: {
      time: ["2026-12-17T15:00", "2026-12-17T16:00"],
      soil_temperature_0cm: [31.2, 31.8],
      soil_moisture_0_to_1cm: [0.16, 0.18],
      uv_index: [3.8, 4.2],
    },
    daily: {
      time: ["2026-12-17", "2026-12-18", "2026-12-19"],
      weather_code: [1, 61, 3],
      temperature_2m_max: [31, 29, 28],
      temperature_2m_min: [19, 20, 18],
      precipitation_sum: [0, 7.4, 0],
      precipitation_probability_max: [5, 75, 10],
      relative_humidity_2m_max: [55, 92, 70],
      relative_humidity_2m_min: [25, 68, 35],
      wind_speed_10m_max: [14, 18, 12],
      sunshine_duration: [36000, 12000, 28000],
      precipitation_hours: [0, 5, 0],
      et0_fao_evapotranspiration: [4.1, 3.2, 4.4],
    },
  };
}

test("requests weather, reference ET0 and shallow soil estimates and normalizes the response", async (t) => {
  delete process.env.OPEN_METEO_API_KEY;
  const urls = [];
  globalThis.fetch = async (input) => {
    urls.push(new URL(String(input)));
    return { ok: true, json: async () => fixture() };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  const result = await fetchOpenMeteoForecast(20.7, 77.0, 5, "Akola, Maharashtra");

  assert.equal(urls.length, 1);
  assert.equal(urls[0].hostname, "api.open-meteo.com");
  assert.equal(urls[0].searchParams.get("forecast_days"), "5");
  assert.match(urls[0].searchParams.get("daily") ?? "", /et0_fao_evapotranspiration/);
  assert.match(urls[0].searchParams.get("daily") ?? "", /relative_humidity_2m_max/);
  assert.match(urls[0].searchParams.get("daily") ?? "", /wind_speed_10m_max/);
  assert.match(urls[0].searchParams.get("hourly") ?? "", /soil_moisture_0_to_1cm/);
  assert.doesNotMatch(urls[0].searchParams.get("hourly") ?? "", /soil_moisture_0_to_7cm/);
  assert.match(urls[0].searchParams.get("hourly") ?? "", /uv_index/);
  assert.doesNotMatch(urls[0].searchParams.get("current") ?? "", /uv_index/);
  assert.match(urls[0].searchParams.get("current") ?? "", /wind_direction_10m/);
  assert.match(urls[0].searchParams.get("current") ?? "", /wind_gusts_10m/);
  assert.equal(result.location.name, "Akola, Maharashtra");
  assert.equal(result.current.temperatureC, 28.4);
  assert.equal(result.current.windDirectionDeg, 225);
  assert.equal(result.current.windGustsKmh, 21.4);
  assert.equal(result.current.cloudCoverPercent, 18);
  assert.equal(result.current.pressureHpa, 1012.6);
  assert.equal(result.current.uvIndex, 4.2);
  assert.equal(result.soilEstimate.temperature0cmC, 31.8);
  assert.equal(result.soilEstimate.moisture0to1cm, 0.18);
  assert.equal(result.daily[1].precipitationProbabilityMax, 75);
  assert.equal(result.daily[1].relativeHumidityMaxPercent, 92);
  assert.equal(result.daily[1].relativeHumidityMinPercent, 68);
  assert.equal(result.daily[1].windSpeedMaxKmh, 18);
  assert.equal(result.daily[1].sunshineDurationSeconds, 12000);
  assert.equal(result.daily[1].precipitationHours, 5);
  assert.equal(result.daily[1].et0Mm, 3.2);
});


test("requests and normalizes a complete eleven-date forecast for pest-watch use", async (t) => {
  delete process.env.OPEN_METEO_API_KEY;
  const base = fixture();
  const daily = {
    time: Array.from({ length: 11 }, (_, index) => "2026-12-" + String(17 + index).padStart(2, "0")),
    weather_code: Array(11).fill(1),
    temperature_2m_max: Array(11).fill(31),
    temperature_2m_min: Array(11).fill(19),
    precipitation_sum: Array(11).fill(0),
    precipitation_probability_max: Array(11).fill(10),
    relative_humidity_2m_max: Array(11).fill(78),
    relative_humidity_2m_min: Array(11).fill(32),
    wind_speed_10m_max: Array(11).fill(16),
    sunshine_duration: Array(11).fill(32000),
    precipitation_hours: Array(11).fill(0),
    et0_fao_evapotranspiration: Array(11).fill(4),
  };
  const urls = [];
  globalThis.fetch = async (input) => {
    urls.push(new URL(String(input)));
    return { ok: true, json: async () => ({ ...base, daily }) };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  const result = await fetchOpenMeteoForecast(20.701, 77.042, 11, "Akola, Maharashtra");
  assert.equal(urls[0].searchParams.get("forecast_days"), "11");
  assert.equal(result.daily.length, 11);
  assert.equal(result.daily[10].relativeHumidityMaxPercent, 78);
  assert.equal(result.daily[10].windSpeedMaxKmh, 16);
});

test("records the upstream HTTP status and bounded response body for forecast failures", async (t) => {
  delete process.env.OPEN_METEO_API_KEY;
  globalThis.fetch = async () => ({
    ok: false,
    status: 400,
    text: async () => JSON.stringify({
      error: true,
      reason: "Invalid daily parameter",
    }),
  });
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  await assert.rejects(
    () => fetchOpenMeteoForecast(20.71, 77.01, 5),
    /OPEN_METEO_FORECAST_FAILED: HTTP 400;.*Invalid daily parameter/,
  );
});

test("uses the commercial customer endpoints when an API key is configured", async (t) => {
  process.env.OPEN_METEO_API_KEY = "test-secret";
  const urls = [];
  globalThis.fetch = async (input) => {
    urls.push(new URL(String(input)));
    const url = urls.at(-1);
    if (url.hostname === "customer-geocoding-api.open-meteo.com") {
      return {
        ok: true,
        json: async () => ({
          results: [{
            name: "Akola",
            admin1: "Maharashtra",
            country: "India",
            latitude: 20.71,
            longitude: 77.01,
            timezone: "Asia/Kolkata",
          }],
        }),
      };
    }
    return { ok: true, json: async () => fixture() };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  const result = await fetchOpenMeteoForecastForLocation("Akola, Maharashtra", 5);
  const cachedResult = await fetchOpenMeteoForecastForLocation("Akola, Maharashtra", 5);

  assert.equal(urls.length, 2, "geocoding and forecast should be served from cache on the second lookup");
  assert.equal(cachedResult.location.name, result.location.name);
  assert.equal(urls[0].hostname, "customer-geocoding-api.open-meteo.com");
  assert.equal(urls[0].searchParams.get("apikey"), "test-secret");
  assert.equal(urls[1].hostname, "customer-api.open-meteo.com");
  assert.equal(urls[1].searchParams.get("apikey"), "test-secret");
  assert.equal(result.location.name, "Akola, Maharashtra, India");
});

test("rejects invalid coordinates without making a request", async (t) => {
  let requestCount = 0;
  globalThis.fetch = async () => {
    requestCount += 1;
    return { ok: true, json: async () => fixture() };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  await assert.rejects(
    () => fetchOpenMeteoForecast(120, 77),
    /OPEN_METEO_INVALID_COORDINATES/,
  );
  await assert.rejects(
    () => fetchOpenMeteoForecast(20.7, 77.0, 12),
    /OPEN_METEO_INVALID_FORECAST_DAYS/,
  );
  assert.equal(requestCount, 0);
});

test("uses the public Open-Meteo endpoint in production when no commercial key is configured", async (t) => {
  const originalNodeEnv = process.env.NODE_ENV;
  delete process.env.OPEN_METEO_API_KEY;
  process.env.NODE_ENV = "production";
  const urls = [];
  globalThis.fetch = async (input) => {
    urls.push(new URL(String(input)));
    return { ok: true, json: async () => fixture() };
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
    if (originalNodeEnv === undefined) delete process.env.NODE_ENV;
    else process.env.NODE_ENV = originalNodeEnv;
  });

  const result = await fetchOpenMeteoForecast(20.8, 77.1);
  assert.equal(urls.length, 1);
  assert.equal(urls[0].hostname, "api.open-meteo.com");
  assert.equal(result.current.windDirectionDeg, 225);
});


test("falls back to MET Norway when Open-Meteo daily quota is exhausted and caches the fallback", async (t) => {
  delete process.env.OPEN_METEO_API_KEY;
  const urls = [];
  let openMeteoCalls = 0;
  let metNorwayCalls = 0;
  const now = Date.now();
  const start = Math.floor(now / 3_600_000) * 3_600_000;
  const timeseries = Array.from({ length: 72 }, (_, index) => ({
    time: new Date(start + index * 3_600_000).toISOString(),
    data: {
      instant: {
        details: {
          air_temperature: 20 + (index % 10),
          apparent_air_temperature: 19 + (index % 10),
          relative_humidity: 55,
          wind_speed: 2.5,
          wind_from_direction: 240,
          wind_speed_of_gust: 4,
          cloud_area_fraction: 30,
          air_pressure_at_sea_level: 1010,
        },
      },
      next_1_hours: {
        summary: { symbol_code: "lightrain" },
        details: {
          precipitation_amount: 0.2,
          probability_of_precipitation: 60,
          ultraviolet_index_clear_sky_max: 3,
        },
      },
    },
  }));

  globalThis.fetch = async (input, init) => {
    const url = new URL(String(input));
    urls.push({ url, init });
    if (url.hostname === "api.open-meteo.com") {
      openMeteoCalls += 1;
      return {
        ok: false,
        status: 429,
        text: async () => JSON.stringify({
          error: true,
          reason: "Daily API request limit exceeded. Please try again tomorrow.",
        }),
      };
    }
    if (url.hostname === "api.met.no") {
      metNorwayCalls += 1;
      return {
        ok: true,
        status: 200,
        headers: {
          get: (name) => {
            if (name.toLowerCase() === "expires") {
              return new Date(Date.now() + 4 * 60 * 60 * 1000).toUTCString();
            }
            if (name.toLowerCase() === "last-modified") {
              return new Date().toUTCString();
            }
            return null;
          },
        },
        json: async () => ({
          properties: {
            meta: { updated_at: new Date().toISOString() },
            timeseries,
          },
        }),
      };
    }
    throw new Error("Unexpected weather host: " + url.hostname);
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  const result = await fetchOpenMeteoForecast(
    22.1357,
    77.2468,
    5,
    "Test field, Maharashtra",
    "Asia/Kolkata",
  );

  assert.equal(openMeteoCalls, 1);
  assert.equal(metNorwayCalls, 1);
  assert.equal(result.provider, "MET Norway");
  assert.equal(result.current.temperatureC, 20);
  assert.equal(result.current.windSpeedKmh, 9);
  assert.equal(result.soilEstimate.moisture0to1cm, null);
  assert.equal(result.daily[0].et0Mm, null);
  assert.ok(Date.parse(result.cacheExpiresAt) >= now + 3 * 60 * 60 * 1000);
  assert.equal(urls[1].url.searchParams.get("lat"), "22.1357");
  assert.equal(urls[1].url.searchParams.get("lon"), "77.2468");
  assert.match(urls[1].init.headers["User-Agent"], /SENSOTECH/);

  const cached = await fetchOpenMeteoForecast(
    22.1357,
    77.2468,
    5,
    "Test field, Maharashtra",
    "Asia/Kolkata",
  );
  assert.equal(cached.provider, "MET Norway");
  assert.equal(openMeteoCalls, 1);
  assert.equal(metNorwayCalls, 1);
});


test("allocates MET Norway interval rainfall across local midnight and keeps daily symbols separate from instantaneous cloud cover", async (t) => {
  delete process.env.OPEN_METEO_API_KEY;
  const now = Date.now();
  const timeseries = [
    {
      time: "2026-12-20T06:30:00Z",
      data: {
        instant: { details: { air_temperature: 26, cloud_area_fraction: 100 } },
        next_1_hours: {
          summary: { symbol_code: "partlycloudy_day" },
          details: { precipitation_amount: 0, probability_of_precipitation: 10 },
        },
      },
    },
    {
      time: "2026-12-20T18:00:00Z",
      data: {
        instant: { details: { air_temperature: 20, cloud_area_fraction: 95 } },
        next_6_hours: {
          summary: { symbol_code: "rain" },
          details: { precipitation_amount: 6, probability_of_precipitation: 80 },
        },
      },
    },
    {
      time: "2026-12-21T00:00:00Z",
      data: {
        instant: { details: { air_temperature: 18, cloud_area_fraction: 70 } },
        next_6_hours: {
          summary: { symbol_code: "cloudy" },
          details: { precipitation_amount: 12, probability_of_precipitation: 40 },
        },
      },
    },
    {
      time: "2026-12-21T06:30:00Z",
      data: {
        instant: { details: { air_temperature: 21, cloud_area_fraction: 35 } },
        next_1_hours: {
          summary: { symbol_code: "cloudy" },
          details: { precipitation_amount: 0, probability_of_precipitation: 5 },
        },
      },
    },
    {
      time: "2026-12-21T12:30:00Z",
      data: { instant: { details: { air_temperature: 24, cloud_area_fraction: 20 } } },
    },
  ];

  globalThis.fetch = async (input) => {
    const url = new URL(String(input));
    if (url.hostname === "api.open-meteo.com") {
      return { ok: false, status: 429, text: async () => "Daily quota exceeded" };
    }
    if (url.hostname === "api.met.no") {
      return {
        ok: true,
        status: 200,
        headers: {
          get: (name) => name.toLowerCase() === "expires"
            ? new Date(Date.now() + 4 * 60 * 60 * 1000).toUTCString()
            : null,
        },
        json: async () => ({ properties: { timeseries } }),
      };
    }
    throw new Error("Unexpected weather host: " + url.hostname);
  };

  t.after(() => {
    globalThis.fetch = originalFetch;
    if (originalApiKey === undefined) delete process.env.OPEN_METEO_API_KEY;
    else process.env.OPEN_METEO_API_KEY = originalApiKey;
  });

  const result = await fetchOpenMeteoForecast(
    17.1234,
    79.2345,
    5,
    "Midnight boundary test, India",
    "Asia/Kolkata",
  );

  assert.equal(result.provider, "MET Norway");
  assert.equal(result.current.cloudCoverPercent, 100);
  assert.equal(result.current.weatherCode, 2);
  assert.equal(result.daily[0].weatherCode, 2);
  assert.equal(result.daily[1].weatherCode, 3);
  assert.equal(result.daily[0].date, "2026-12-20");
  assert.equal(result.daily[1].date, "2026-12-21");
  assert.equal(result.daily[0].precipitationMm, 0.5);
  assert.equal(result.daily[1].precipitationMm, 17.5);
  assert.equal(result.daily[0].precipitationProbabilityMax, 80);
  assert.equal(result.daily[1].precipitationProbabilityMax, 80);
  assert.ok(Date.parse(result.fetchedAt) >= now);
});
