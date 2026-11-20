
import { useAuth } from "@clerk/react";
import { useEffect, useMemo, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

type MetricKey =
  | "nitrogen"
  | "phosphorus"
  | "potassium"
  | "moisture"
  | "temperature"
  | "ph"
  | "ec";

type SensorReading = {
  id?: number | string;
  sensorPath?: string;
  measuredAt: string | null;
  receivedAt: string | null;
  nitrogen: number | null;
  phosphorus: number | null;
  potassium: number | null;
  moisture: number | null;
  temperature: number | null;
  ph: number | null;
  ec: number | null;
};

type MetricSummary = {
  average: number | null;
  minimum: number | null;
  maximum: number | null;
  latest: number | null;
  count: number;
};

type MetricConfig = {
  key: MetricKey;
  label: string;
  shortLabel: string;
  unit: string;
  color: string;
  decimals: number;
};

type ApiRecord = Record<string, unknown>;

const API_BASE = "/api/sensor-data";

const METRICS: MetricConfig[] = [
  {
    key: "nitrogen",
    label: "Nitrogen",
    shortLabel: "N",
    unit: "mg/L",
    color: "#16a34a",
    decimals: 1,
  },
  {
    key: "phosphorus",
    label: "Phosphorus",
    shortLabel: "P",
    unit: "mg/L",
    color: "#2563eb",
    decimals: 1,
  },
  {
    key: "potassium",
    label: "Potassium",
    shortLabel: "K",
    unit: "mg/L",
    color: "#9333ea",
    decimals: 1,
  },
  {
    key: "moisture",
    label: "Soil Moisture",
    shortLabel: "Moisture",
    unit: "%",
    color: "#0891b2",
    decimals: 1,
  },
  {
    key: "temperature",
    label: "Soil Temperature",
    shortLabel: "Temperature",
    unit: "°C",
    color: "#ea580c",
    decimals: 1,
  },
  {
    key: "ph",
    label: "Soil pH",
    shortLabel: "pH",
    unit: "pH",
    color: "#ca8a04",
    decimals: 2,
  },
  {
    key: "ec",
    label: "Electrical Conductivity",
    shortLabel: "EC",
    unit: "µS/cm",
    color: "#db2777",
    decimals: 1,
  },
];

const PAGE_SIZE = 10;

function isRecord(value: unknown): value is ApiRecord {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function toNumber(value: unknown): number | null {
  if (typeof value === "number" && Number.isFinite(value)) {
    return value;
  }

  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

function toDateString(value: unknown): string | null {
  if (value instanceof Date && !Number.isNaN(value.getTime())) {
    return value.toISOString();
  }

  if (typeof value === "string" || typeof value === "number") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? null : date.toISOString();
  }

  return null;
}

function normalizeReading(value: unknown): SensorReading | null {
  if (!isRecord(value)) return null;

  return {
    id:
      typeof value.id === "number" || typeof value.id === "string"
        ? value.id
        : undefined,
    sensorPath:
      typeof value.sensorPath === "string" ? value.sensorPath : undefined,
    measuredAt: toDateString(value.measuredAt),
    receivedAt: toDateString(value.receivedAt),
    nitrogen: toNumber(value.nitrogen),
    phosphorus: toNumber(value.phosphorus),
    potassium: toNumber(value.potassium),
    moisture: toNumber(value.moisture),
    temperature: toNumber(value.temperature),
    ph: toNumber(value.ph),
    ec: toNumber(value.ec),
  };
}

function getReadingDate(reading: SensorReading): string | null {
  return reading.measuredAt || reading.receivedAt;
}

function formatDate(value: string | null): string {
  if (!value) return "Time unavailable";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Time unavailable";

  return date.toLocaleString();
}

function formatChartDate(value: string | null): string {
  if (!value) return "Unknown";

  const date = new Date(value);

  if (Number.isNaN(date.getTime())) return "Unknown";

  return date.toLocaleDateString(undefined, {
    day: "2-digit",
    month: "short",
  });
}

function formatValue(
  value: number | null,
  decimals = 1,
  unit = "",
): string {
  if (value === null || !Number.isFinite(value)) return "N/A";

  return `${value.toFixed(decimals)}${unit ? ` ${unit}` : ""}`;
}

function localDateInput(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function readSummaryNumber(
  record: ApiRecord | null,
  keys: string[],
): number | null {
  if (!record) return null;

  for (const key of keys) {
    const parsed = toNumber(record[key]);
    if (parsed !== null) return parsed;
  }

  return null;
}

function calculateSummary(
  readings: SensorReading[],
  key: MetricKey,
): MetricSummary {
  const values = readings
    .map((reading) => reading[key])
    .filter((value): value is number => value !== null);

  if (values.length === 0) {
    return {
      average: null,
      minimum: null,
      maximum: null,
      latest: null,
      count: 0,
    };
  }

  return {
    average: values.reduce((total, value) => total + value, 0) / values.length,
    minimum: Math.min(...values),
    maximum: Math.max(...values),
    latest: values[values.length - 1],
    count: values.length,
  };
}

function getSummary(
  readings: SensorReading[],
  key: MetricKey,
  serverStatistics: ApiRecord | null,
): MetricSummary {
  const calculated = calculateSummary(readings, key);
  const serverMetric = isRecord(serverStatistics?.[key])
    ? serverStatistics[key] as ApiRecord
    : null;

  if (!serverMetric) return calculated;

  return {
    average:
      readSummaryNumber(serverMetric, ["average", "avg"]) ??
      calculated.average,
    minimum:
      readSummaryNumber(serverMetric, ["minimum", "min"]) ??
      calculated.minimum,
    maximum:
      readSummaryNumber(serverMetric, ["maximum", "max"]) ??
      calculated.maximum,
    latest:
      readSummaryNumber(serverMetric, ["latest", "last"]) ??
      calculated.latest,
    count:
      readSummaryNumber(serverMetric, ["count", "totalReadings"]) ??
      calculated.count,
  };
}

// Clerk authentication token is attached to every API request.
async function fetchJson(
  url: string,
  signal: AbortSignal,
  token: string,
): Promise<ApiRecord> {
  const response = await fetch(url, {
    credentials: "include",
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
    signal,
  });

  if (!response.ok) {
    throw new Error(
      `Request failed (${response.status}): ${response.statusText}`,
    );
  }

  const payload: unknown = await response.json();

  if (!isRecord(payload)) {
    throw new Error("The server returned an invalid response.");
  }

  return payload;
}

export const Historical = () => {
  const { getToken } = useAuth();

  const [farmId, setFarmId] = useState("mauli");
  const [period, setPeriod] = useState("30d");
  const [customStart, setCustomStart] = useState("");
  const [customEnd, setCustomEnd] = useState("");

  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [statistics, setStatistics] = useState<ApiRecord | null>(null);
  const [trends, setTrends] = useState<ApiRecord | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [page, setPage] = useState(0);
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadHistory() {
      if (period === "custom") {
        if (!customStart || !customEnd) {
          setReadings([]);
          setStatistics(null);
          setTrends(null);
          setIsLoading(false);
          return;
        }

        if (customStart > customEnd) {
          setError("Start date must be before the end date.");
          setIsLoading(false);
          return;
        }
      }

      setIsLoading(true);
      setError("");
      setPage(0);

      const params = new URLSearchParams({
        farmId,
        period,
      });

      if (period === "custom") {
        params.set("startDate", customStart);
        params.set("endDate", customEnd);
      }

      try {
        const token = await getToken();

        if (!token) {
          throw new Error("Session expired. Please sign in again.");
        }

        const historyPayload = await fetchJson(
          `${API_BASE}/history?${params.toString()}`,
          controller.signal,
          token,
        );

        const rawReadings = Array.isArray(historyPayload.readings)
          ? historyPayload.readings
          : Array.isArray(historyPayload.data)
            ? historyPayload.data
            : [];

        const normalized = rawReadings
          .map(normalizeReading)
          .filter((reading): reading is SensorReading => reading !== null)
          .sort((a, b) => {
            const dateA = getReadingDate(a);
            const dateB = getReadingDate(b);

            return (
              new Date(dateA || 0).getTime() -
              new Date(dateB || 0).getTime()
            );
          });

        setReadings(normalized);

        const [statisticsResult, trendsResult] = await Promise.allSettled([
          fetchJson(
            `${API_BASE}/statistics?${params.toString()}`,
            controller.signal,
            token,
          ),
          fetchJson(
            `${API_BASE}/trends?${params.toString()}`,
            controller.signal,
            token,
          ),
        ]);

        if (statisticsResult.status === "fulfilled") {
          const payload = statisticsResult.value;
          setStatistics(
            isRecord(payload.statistics)
              ? payload.statistics
              : payload,
          );
        } else {
          setStatistics(null);
        }

        if (trendsResult.status === "fulfilled") {
          const payload = trendsResult.value;
          setTrends(isRecord(payload.trends) ? payload.trends : payload);
        } else {
          setTrends(null);
        }
      } catch (caught) {
        if (caught instanceof Error && caught.name === "AbortError") {
          return;
        }

        setError(
          caught instanceof Error
            ? caught.message
            : "Unable to load historical sensor data.",
        );
        setReadings([]);
        setStatistics(null);
        setTrends(null);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void loadHistory();

    return () => controller.abort();
  }, [
    farmId,
    period,
    customStart,
    customEnd,
    refreshKey,
    getToken,
  ]);

  const pageCount = Math.max(1, Math.ceil(readings.length / PAGE_SIZE));

  const visibleReadings = useMemo(
    () =>
      readings.slice(
        page * PAGE_SIZE,
        page * PAGE_SIZE + PAGE_SIZE,
      ),
    [readings, page],
  );

  const previousPeriod = useMemo(() => {
    if (!statistics) return null;

    const candidate =
      statistics.previousPeriod ??
      statistics.previous ??
      (isRecord(statistics.comparison)
        ? statistics.comparison.previousPeriod
        : null);

    return isRecord(candidate) ? candidate : null;
  }, [statistics]);

  function handlePeriodChange(nextPeriod: string) {
    setPeriod(nextPeriod);
    setPage(0);

    if (nextPeriod === "custom") {
      const end = new Date();
      const start = new Date();
      start.setDate(start.getDate() - 30);

      setCustomStart(localDateInput(start));
      setCustomEnd(localDateInput(end));
    }
  }

  function getTrend(key: MetricKey): {
    direction: string;
    changePercent: number | null;
  } {
    const apiTrend = isRecord(trends?.[key])
      ? trends[key] as ApiRecord
      : null;

    const apiDirection =
      typeof apiTrend?.direction === "string"
        ? apiTrend.direction
        : null;

    const apiChange = readSummaryNumber(apiTrend, [
      "changePercent",
      "percentageChange",
    ]);

    if (apiDirection) {
      return {
        direction: apiDirection,
        changePercent: apiChange,
      };
    }

    const values = readings
      .map((reading) => reading[key])
      .filter((value): value is number => value !== null);

    if (values.length < 2) {
      return {
        direction: "Insufficient data",
        changePercent: null,
      };
    }

    const first = values[0];
    const last = values[values.length - 1];

    if (first === 0) {
      return {
        direction: last === 0 ? "Stable" : "Changed",
        changePercent: null,
      };
    }

    const changePercent = ((last - first) / Math.abs(first)) * 100;

    return {
      direction:
        Math.abs(changePercent) < 0.5
          ? "Stable"
          : changePercent > 0
            ? "Increasing"
            : "Decreasing",
      changePercent,
    };
  }

  return (
    <main className="mx-auto w-full max-w-7xl space-y-6 p-4 md:p-6">
      <style>{`
        @media print {
          body { background: white !important; }
          .no-print { display: none !important; }
          .print-full { max-width: 100% !important; padding: 0 !important; }
          .historical-card { break-inside: avoid; box-shadow: none !important; }
        }
      `}</style>

      <header className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-green-700">
            SENSOTECH · Soil Intelligence
          </p>
          <h1 className="mt-1 text-2xl font-bold text-gray-900 md:text-3xl">
            Historical Soil Data
          </h1>
          <p className="mt-1 text-sm text-gray-500">
            Explore recorded soil measurements and their changes over time.
          </p>
        </div>

        <button
          type="button"
          onClick={() => window.print()}
          className="no-print rounded-lg bg-green-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-green-800"
        >
          Print Soil Report
        </button>
      </header>

      <section className="no-print rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <div>
            <label
              htmlFor="historical-farm"
              className="mb-1.5 block text-sm font-medium text-gray-700"
            >
              Select Farm
            </label>
            <select
              id="historical-farm"
              value={farmId}
              onChange={(event) => setFarmId(event.target.value)}
              className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-sm outline-none focus:border-green-600 focus:ring-2 focus:ring-green-100"
            >
              <option value="mauli">Mauli Farm</option>
              <option value="sarvadnya">Sarvadnya Farm</option>
              <option value="kranti">Kranti Farm</option>
            </select>
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-medium text-gray-700">
              Date Range
            </span>
            <div className="flex flex-wrap gap-2">
              {[
                { value: "7d", label: "7 Days" },
                { value: "15d", label: "15 Days" },
                { value: "30d", label: "30 Days" },
                { value: "custom", label: "Custom" },
              ].map((option) => (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => handlePeriodChange(option.value)}
                  className={`rounded-lg border px-3 py-2 text-sm font-medium ${
                    period === option.value
                      ? "border-green-700 bg-green-700 text-white"
                      : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50"
                  }`}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {period === "custom" && (
          <div className="mt-4 grid grid-cols-1 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="historical-start"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                Start Date
              </label>
              <input
                id="historical-start"
                type="date"
                value={customStart}
                max={customEnd || undefined}
                onChange={(event) => setCustomStart(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="historical-end"
                className="mb-1 block text-sm font-medium text-gray-700"
              >
                End Date
              </label>
              <input
                id="historical-end"
                type="date"
                value={customEnd}
                min={customStart || undefined}
                max={localDateInput(new Date())}
                onChange={(event) => setCustomEnd(event.target.value)}
                className="w-full rounded-lg border border-gray-300 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            disabled={isLoading}
            className="rounded-lg border border-gray-300 px-4 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
          >
            Refresh Data
          </button>
        </div>
      </section>

      {isLoading && (
        <div className="rounded-xl border border-gray-200 bg-white p-10 text-center">
          <div className="mx-auto h-8 w-8 animate-spin rounded-full border-4 border-green-100 border-t-green-700" />
          <p className="mt-3 text-sm text-gray-600">
            Loading historical soil readings...
          </p>
        </div>
      )}

      {!isLoading && error && (
        <section className="rounded-xl border border-red-200 bg-red-50 p-5">
          <h2 className="font-semibold text-red-800">
            Unable to load soil history
          </h2>
          <p className="mt-1 text-sm text-red-700">{error}</p>
          <button
            type="button"
            onClick={() => setRefreshKey((value) => value + 1)}
            className="no-print mt-3 rounded-lg bg-red-700 px-4 py-2 text-sm font-semibold text-white"
          >
            Try Again
          </button>
        </section>
      )}

      {!isLoading && !error && readings.length === 0 && (
        <section className="rounded-xl border border-dashed border-gray-300 bg-white px-6 py-12 text-center">
          <div className="text-4xl">📊</div>
          <h2 className="mt-3 text-lg font-semibold text-gray-800">
            No Historical Readings Yet
          </h2>
          <p className="mx-auto mt-2 max-w-md text-sm text-gray-500">
            No valid sensor readings were found for this farm and date range.
            Historical graphs and statistics will appear when real readings
            are available.
          </p>
        </section>
      )}

      {!isLoading && !error && readings.length > 0 && (
        <>
          <section>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-gray-900">
                Soil Measurement Summary
              </h2>
              <span className="text-xs text-gray-500">
                {readings.length} recorded readings
              </span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              {METRICS.map((metric) => {
                const summary = getSummary(
                  readings,
                  metric.key,
                  statistics,
                );

                return (
                  <article
                    key={metric.key}
                    className="historical-card rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                  >
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium text-gray-500">
                        {metric.label}
                      </p>
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: metric.color }}
                      />
                    </div>

                    <p className="mt-2 text-2xl font-bold text-gray-900">
                      {formatValue(
                        summary.latest,
                        metric.decimals,
                        metric.unit,
                      )}
                    </p>

                    <p className="mt-1 text-xs text-gray-500">
                      Latest recorded value
                    </p>

                    <div className="mt-3 grid grid-cols-2 gap-2 border-t border-gray-100 pt-3">
                      <div>
                        <p className="text-xs text-gray-400">Average</p>
                        <p className="text-sm font-semibold text-gray-700">
                          {formatValue(summary.average, metric.decimals)}
                        </p>
                      </div>
                      <div>
                        <p className="text-xs text-gray-400">Min / Max</p>
                        <p className="text-sm font-semibold text-gray-700">
                          {formatValue(summary.minimum, metric.decimals)} /{" "}
                          {formatValue(summary.maximum, metric.decimals)}
                        </p>
                      </div>
                    </div>

                    <p className="mt-2 text-xs text-gray-400">
                      Based on {summary.count} available values
                    </p>
                  </article>
                );
              })}
            </div>
          </section>

          {previousPeriod && (
            <section className="rounded-xl border border-gray-200 bg-white p-4">
              <h2 className="font-bold text-gray-900">
                Previous Period Comparison
              </h2>
              <p className="mt-1 text-xs text-gray-500">
                Comparison is displayed only when the API supplies previous
                period statistics.
              </p>

              <div className="mt-3 grid grid-cols-2 gap-3 md:grid-cols-4">
                {METRICS.map((metric) => {
                  const previousMetric = isRecord(previousPeriod[metric.key])
                    ? previousPeriod[metric.key] as ApiRecord
                    : null;

                  const previousAverage = readSummaryNumber(
                    previousMetric,
                    ["average", "avg"],
                  );

                  const currentAverage = getSummary(
                    readings,
                    metric.key,
                    statistics,
                  ).average;

                  return (
                    <div key={metric.key} className="rounded-lg bg-gray-50 p-3">
                      <p className="text-xs text-gray-500">{metric.label}</p>
                      <p className="mt-1 text-sm font-semibold text-gray-800">
                        Current: {formatValue(currentAverage, metric.decimals)}
                      </p>
                      <p className="text-sm text-gray-600">
                        Previous: {formatValue(previousAverage, metric.decimals)}
                      </p>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          <section>
            <div className="mb-3">
              <h2 className="text-lg font-bold text-gray-900">
                Historical Soil Trends
              </h2>
              <p className="text-xs text-gray-500">
                Trends describe numerical movement only; increasing or
                decreasing does not automatically mean better soil health.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
              {METRICS.map((metric) => {
                const chartData = readings.map((reading) => ({
                  date: formatChartDate(getReadingDate(reading)),
                  value: reading[metric.key],
                  fullDate: formatDate(getReadingDate(reading)),
                }));

                const hasValues = chartData.some(
                  (point) => point.value !== null,
                );

                const trend = getTrend(metric.key);

                return (
                  <article
                    key={metric.key}
                    className="historical-card rounded-xl border border-gray-200 bg-white p-4 shadow-sm"
                  >
                    <div className="mb-3 flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-gray-900">
                          {metric.label}
                        </h3>
                        <p className="text-xs text-gray-500">
                          {metric.unit}
                        </p>
                      </div>

                      <div className="text-right">
                        <p className="text-xs text-gray-500">Numerical trend</p>
                        <p className="text-sm font-semibold text-gray-800">
                          {trend.direction}
                        </p>
                        {trend.changePercent !== null && (
                          <p className="text-xs text-gray-500">
                            {trend.changePercent > 0 ? "+" : ""}
                            {trend.changePercent.toFixed(1)}%
                          </p>
                        )}
                      </div>
                    </div>

                    {hasValues ? (
                      <div className="h-64 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart
                            data={chartData}
                            margin={{
                              top: 8,
                              right: 12,
                              bottom: 8,
                              left: 0,
                            }}
                          >
                            <CartesianGrid
                              stroke="#e5e7eb"
                              strokeDasharray="3 3"
                            />
                            <XAxis
                              dataKey="date"
                              tick={{ fontSize: 11 }}
                              minTickGap={20}
                            />
                            <YAxis
                              tick={{ fontSize: 11 }}
                              width={48}
                              domain={["auto", "auto"]}
                            />
                            <Tooltip
                              labelFormatter={(_, payload) =>
                                payload?.[0]?.payload?.fullDate || "Date unavailable"
                              }
                              formatter={(value) =>
                                formatValue(
                                  toNumber(value),
                                  metric.decimals,
                                  metric.unit,
                                )
                              }
                            />
                            <Line
                              type="monotone"
                              dataKey="value"
                              name={metric.label}
                              stroke={metric.color}
                              strokeWidth={2.5}
                              dot={{ r: 3 }}
                              activeDot={{ r: 5 }}
                              connectNulls={false}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </div>
                    ) : (
                      <div className="flex h-64 items-center justify-center rounded-lg bg-gray-50 text-sm text-gray-500">
                        No recorded values for this metric.
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          </section>

          <section className="historical-card overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 p-4">
              <div>
                <h2 className="font-bold text-gray-900">
                  Historical Readings
                </h2>
                <p className="text-xs text-gray-500">
                  Actual records stored in the sensor history database
                </p>
              </div>
              <span className="text-xs text-gray-500">
                Page {page + 1} of {pageCount}
              </span>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full min-w-[850px] text-left">
                <thead className="bg-gray-50 text-xs uppercase text-gray-500">
                  <tr>
                    <th className="px-4 py-3">Date / Time</th>
                    <th className="px-4 py-3">N</th>
                    <th className="px-4 py-3">P</th>
                    <th className="px-4 py-3">K</th>
                    <th className="px-4 py-3">Moisture</th>
                    <th className="px-4 py-3">Temperature</th>
                    <th className="px-4 py-3">pH</th>
                    <th className="px-4 py-3">EC</th>
                  </tr>
                </thead>

                <tbody className="divide-y divide-gray-100">
                  {visibleReadings.map((reading, index) => (
                    <tr
                      key={reading.id ?? `${getReadingDate(reading)}-${index}`}
                      className="text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <td className="whitespace-nowrap px-4 py-3">
                        {formatDate(getReadingDate(reading))}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.nitrogen, 1)}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.phosphorus, 1)}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.potassium, 1)}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.moisture, 1, "%")}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.temperature, 1, "°C")}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.ph, 2)}
                      </td>
                      <td className="px-4 py-3">
                        {formatValue(reading.ec, 1)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="no-print flex items-center justify-between gap-3 border-t border-gray-100 p-4">
              <p className="text-xs text-gray-500">
                Showing {visibleReadings.length} of {readings.length} readings
              </p>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={page === 0}
                  onClick={() => setPage((current) => Math.max(0, current - 1))}
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Previous
                </button>
                <button
                  type="button"
                  disabled={page >= pageCount - 1}
                  onClick={() =>
                    setPage((current) => Math.min(pageCount - 1, current + 1))
                  }
                  className="rounded-lg border border-gray-300 px-3 py-2 text-sm disabled:cursor-not-allowed disabled:opacity-40"
                >
                  Next
                </button>
              </div>
            </div>
          </section>

          <footer className="rounded-lg border border-green-100 bg-green-50 p-4 text-xs text-green-900">
            <strong>Data integrity note:</strong> This report displays readings
            received from the historical sensor API. Measurement time uses
            the hardware timestamp when available; otherwise, the backend
            receipt time is displayed. Missing values are not replaced with
            zero.
          </footer>
        </>
      )}
    </main>
  );
};

export default Historical;
