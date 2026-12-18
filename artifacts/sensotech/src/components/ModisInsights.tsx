import { useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  Database,
  Info,
  LoaderCircle,
  Satellite,
  ThermometerSun,
  Leaf,
} from "lucide-react";
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { apiFetch } from "@/lib/api-url";

type ModisStatus = "pending" | "processing" | "done" | "error" | "unknown";

interface ModisVegetationPoint {
  date: string;
  terraNdvi: number | null;
  terraEvi: number | null;
  aquaNdvi: number | null;
  aquaEvi: number | null;
}

interface ModisThermalPoint {
  date: string;
  terraDayCelsius: number | null;
  terraNightCelsius: number | null;
  aquaDayCelsius: number | null;
  aquaNightCelsius: number | null;
}

interface ModisResult {
  from: string;
  to: string;
  samplePoint: { latitude: number; longitude: number };
  vegetation: ModisVegetationPoint[];
  thermal: ModisThermalPoint[];
  quality: {
    terraVegetationAccepted: number;
    terraVegetationRejected: number;
    aquaVegetationAccepted: number;
    aquaVegetationRejected: number;
    terraThermalDayAccepted: number;
    terraThermalNightAccepted: number;
    aquaThermalDayAccepted: number;
    aquaThermalNightAccepted: number;
  };
  source: string;
  generatedAt: string;
  limitations: string[];
}

interface ModisInsightsProps {
  farmId: string;
  farmName: string;
  boundarySaved: boolean;
}

interface ProviderStatus {
  configured: boolean;
  requiredEnvironmentVariables?: string[];
  products?: string[];
}

interface TaskStartResponse {
  taskId: string;
  status: ModisStatus;
  error?: string;
}

interface TaskPollResponse {
  status: ModisStatus;
  progress: number | null;
  result?: ModisResult;
  error?: string;
}

function dateValue(date: Date): string {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function daysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return dateValue(date);
}

function latestValue<T extends object, K extends keyof T>(
  values: T[],
  field: K,
): T[K] | null {
  for (let index = values.length - 1; index >= 0; index -= 1) {
    const value = values[index][field];
    if (typeof value === "number" && Number.isFinite(value)) return value as T[K];
  }
  return null;
}

function formatMetric(value: number | null, suffix = ""): string {
  return value === null ? "No quality observation" : value.toFixed(2) + suffix;
}

function formatDate(value: string): string {
  const parsed = new Date(value + "T00:00:00");
  return Number.isFinite(parsed.getTime())
    ? parsed.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })
    : value;
}

export default function ModisInsights({
  farmId,
  farmName,
  boundarySaved,
}: ModisInsightsProps) {
  const [provider, setProvider] = useState<ProviderStatus | null>(null);
  const [providerError, setProviderError] = useState<string | null>(null);
  const [from, setFrom] = useState(daysAgo(1095));
  const [to, setTo] = useState(dateValue(new Date()));
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [taskId, setTaskId] = useState<string | null>(null);
  const [taskStatus, setTaskStatus] = useState<ModisStatus | null>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const [result, setResult] = useState<ModisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiFetch("/api/satellite/modis/status")
      .then(async (response) => {
        const payload = (await response.json().catch(() => ({}))) as ProviderStatus & { error?: string };
        if (!response.ok) throw new Error(payload.error || "Could not check NASA MODIS connection.");
        if (active) setProvider(payload);
      })
      .catch((cause) => {
        if (active) setProviderError(cause instanceof Error ? cause.message : "Could not check NASA MODIS connection.");
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!taskId || taskStatus === "done" || taskStatus === "error") return;
    let active = true;
    let timer: number | undefined;

    const poll = async () => {
      try {
        const response = await apiFetch("/api/satellite/modis/analysis/" + encodeURIComponent(taskId));
        const payload = (await response.json().catch(() => ({}))) as TaskPollResponse & { error?: string };
        if (!response.ok) throw new Error(payload.error || "NASA MODIS status could not be retrieved.");
        if (!active) return;
        setTaskStatus(payload.status);
        setProgress(payload.progress);

        if (payload.status === "done" && payload.result) {
          setResult(payload.result);
          setError(null);
        } else if (payload.status === "error") {
          setError(payload.error || "NASA could not produce usable MODIS results for this date range.");
        } else {
          timer = window.setTimeout(() => void poll(), 12_000);
        }
      } catch (cause) {
        if (!active) return;
        setError(cause instanceof Error ? cause.message : "NASA MODIS results are temporarily unavailable.");
        setTaskStatus("error");
      }
    };

    timer = window.setTimeout(() => void poll(), 12_000);
    return () => {
      active = false;
      if (timer !== undefined) window.clearTimeout(timer);
    };
  }, [taskId, taskStatus]);

  const startAnalysis = async () => {
    if (!boundarySaved || !provider?.configured || isSubmitting) return;
    if (!from || !to || from > to || to > dateValue(new Date())) {
      setError("Choose a valid date range ending today or earlier.");
      return;
    }
    const range = (Date.parse(to + "T00:00:00Z") - Date.parse(from + "T00:00:00Z")) / 86_400_000;
    if (range > 1095) {
      setError("Choose a date range of 3 years or less.");
      return;
    }

    setIsSubmitting(true);
    setError(null);
    setTaskId(null);
    setTaskStatus(null);
    setProgress(null);
    setResult(null);
    try {
      const response = await apiFetch("/api/satellite/modis/analysis", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ farmId, from, to }),
      });
      const payload = (await response.json().catch(() => ({}))) as TaskStartResponse & { error?: string };
      if (!response.ok || !payload.taskId) {
        throw new Error(payload.error || "NASA MODIS analysis could not be started.");
      }
      setTaskId(payload.taskId);
      setTaskStatus(payload.status || "pending");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "NASA MODIS analysis could not be started.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const vegetationData = useMemo(() => result?.vegetation ?? [], [result]);
  const thermalData = useMemo(() => result?.thermal ?? [], [result]);


  const statusLabel = taskStatus === "pending"
    ? "Queued with NASA"
    : taskStatus === "processing"
      ? "NASA is processing"
      : taskStatus === "done"
        ? "Analysis complete"
        : taskStatus === "error"
          ? "Analysis failed"
          : taskStatus === "unknown"
            ? "Checking task"
            : "Ready";

  return (
    <section
      className="mt-6 rounded-2xl border p-4 sm:p-5"
      style={{ background: "rgba(4,20,9,0.94)", borderColor: "rgba(74,222,128,0.22)" }}
    >
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-green-300/20 bg-green-300/10">
            <Database size={19} className="text-green-200" />
          </div>
          <div>
            <h2 className="text-base font-black text-white">MODIS numerical intelligence</h2>
            <p className="mt-1 text-xs text-white/50">Terra + Aqua · vegetation and day/night thermal archive</p>
          </div>
        </div>
        {taskStatus && (
          <span className="rounded-full border border-white/10 bg-white/5 px-3 py-1.5 text-[10px] font-semibold text-green-100">
            {statusLabel}{progress !== null ? " · " + Math.round(progress) + "%" : ""}
          </span>
        )}
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
        <label className="block text-xs text-white/60">
          From
          <input
            type="date"
            value={from}
            max={to}
            onChange={(event) => setFrom(event.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-xs text-white"
            style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
          />
        </label>
        <label className="block text-xs text-white/60">
          To
          <input
            type="date"
            value={to}
            min={from}
            max={dateValue(new Date())}
            onChange={(event) => setTo(event.target.value)}
            className="mt-1 w-full rounded-lg border px-3 py-2 text-xs text-white"
            style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
          />
        </label>
        <button
          type="button"
          onClick={() => void startAnalysis()}
          disabled={!boundarySaved || !provider?.configured || isSubmitting || taskStatus === "pending" || taskStatus === "processing"}
          className="self-end rounded-xl px-4 py-2.5 text-xs font-black text-[#031207] disabled:cursor-not-allowed disabled:opacity-40"
          style={{ background: "linear-gradient(135deg,#16a34a,#4ade80)" }}
        >
          {isSubmitting ? "Submitting…" : taskStatus === "pending" || taskStatus === "processing" ? "Processing…" : "Run MODIS analysis"}
        </button>
      </div>

      {!boundarySaved && (
        <p className="mt-3 rounded-lg border border-amber-300/15 bg-amber-400/5 p-3 text-xs text-amber-100/75">
          Save this farm boundary before starting a MODIS numerical analysis.
        </p>
      )}
      {provider && !provider.configured && (
        <p className="mt-3 rounded-lg border border-amber-300/15 bg-amber-400/5 p-3 text-xs leading-relaxed text-amber-100/75">
          NASA AppEEARS connection needs server-side Render variables: NASA_EARTHDATA_USERNAME and NASA_EARTHDATA_PASSWORD. Once configured, this panel can request the numerical products. No sample or placeholder values are shown.
        </p>
      )}
      {providerError && (
        <p className="mt-3 flex items-start gap-2 text-xs text-red-200">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />{providerError}
        </p>
      )}
      {taskStatus && taskStatus !== "done" && taskStatus !== "error" && (
        <p className="mt-3 flex items-center gap-2 text-xs text-sky-100/75">
          <LoaderCircle size={14} className="animate-spin" />
          NASA task accepted. Results are retrieved automatically when processing finishes.
        </p>
      )}
      {error && (
        <p className="mt-3 flex items-start gap-2 text-xs text-red-200">
          <AlertCircle size={14} className="mt-0.5 shrink-0" />{error}
        </p>
      )}

      {result && (
        <div className="mt-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-xs font-bold text-green-100">
              <CheckCircle2 size={15} /> Quality-filtered observations received
            </div>
            <span className="text-[10px] text-white/40">Generated {new Date(result.generatedAt).toLocaleString()}</span>
          </div>

          <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
            <MetricCard icon={<Leaf size={15} />} title="Terra NDVI" value={formatMetric(latestValue(vegetationData, "terraNdvi"))} detail="250 m · 16-day composite"/>
            <MetricCard icon={<Leaf size={15} />} title="Aqua NDVI" value={formatMetric(latestValue(vegetationData, "aquaNdvi"))} detail="250 m · 16-day composite"/>
            <MetricCard icon={<ThermometerSun size={15} />} title="Terra day LST" value={formatMetric(latestValue(thermalData, "terraDayCelsius"), " °C")} detail="1 km · surface temperature"/>
            <MetricCard icon={<ThermometerSun size={15} />} title="Aqua day LST" value={formatMetric(latestValue(thermalData, "aquaDayCelsius"), " °C")} detail="1 km · surface temperature"/>
          </div>

          <div className="grid gap-4 lg:grid-cols-2">
            <ChartPanel title="Vegetation trend · NDVI / EVI" subtitle="Terra and Aqua · 250 m · 16-day best-pixel composites">
              {vegetationData.some((point) => point.terraNdvi !== null || point.terraEvi !== null || point.aquaNdvi !== null || point.aquaEvi !== null) ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={vegetationData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3"/>
                    <XAxis dataKey="date" tickFormatter={formatDate} minTickGap={24} tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }}/>
                    <YAxis domain={[-0.2, 1]} tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }}/>
                    <Tooltip labelFormatter={(label) => formatDate(String(label))} contentStyle={{ background: "#07150c", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, fontSize: 11 }} />
                    <Legend wrapperStyle={{ color: "rgba(255,255,255,0.7)", fontSize: 10 }}/>
                    <Line type="monotone" dataKey="terraNdvi" name="Terra NDVI" stroke="#4ade80" dot={false} connectNulls={false}/>
                    <Line type="monotone" dataKey="aquaNdvi" name="Aqua NDVI" stroke="#86efac" dot={false} strokeDasharray="5 3" connectNulls={false}/>
                    <Line type="monotone" dataKey="terraEvi" name="Terra EVI" stroke="#38bdf8" dot={false} connectNulls={false}/>
                    <Line type="monotone" dataKey="aquaEvi" name="Aqua EVI" stroke="#7dd3fc" dot={false} strokeDasharray="5 3" connectNulls={false}/>
                  </LineChart>
                </ResponsiveContainer>
              ) : <NoObservations/>}
            </ChartPanel>

            <ChartPanel title="Day / night land-surface temperature" subtitle="Terra and Aqua · 1 km · °C after QA and scale conversion">
              {thermalData.some((point) => point.terraDayCelsius !== null || point.terraNightCelsius !== null || point.aquaDayCelsius !== null || point.aquaNightCelsius !== null) ? (
                <ResponsiveContainer width="100%" height={250}>
                  <LineChart data={thermalData} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                    <CartesianGrid stroke="rgba(255,255,255,0.08)" strokeDasharray="3 3"/>
                    <XAxis dataKey="date" tickFormatter={formatDate} minTickGap={24} tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }}/>
                    <YAxis tick={{ fill: "rgba(255,255,255,0.5)", fontSize: 9 }}/>
                    <Tooltip labelFormatter={(label) => formatDate(String(label))} contentStyle={{ background: "#07150c", border: "1px solid rgba(255,255,255,0.15)", borderRadius: 10, fontSize: 11 }}/>
                    <Legend wrapperStyle={{ color: "rgba(255,255,255,0.7)", fontSize: 10 }}/>
                    <Line type="monotone" dataKey="terraDayCelsius" name="Terra day" stroke="#fb923c" dot={false} connectNulls={false}/>
                    <Line type="monotone" dataKey="terraNightCelsius" name="Terra night" stroke="#c084fc" dot={false} connectNulls={false}/>
                    <Line type="monotone" dataKey="aquaDayCelsius" name="Aqua day" stroke="#facc15" dot={false} strokeDasharray="5 3" connectNulls={false}/>
                    <Line type="monotone" dataKey="aquaNightCelsius" name="Aqua night" stroke="#93c5fd" dot={false} strokeDasharray="5 3" connectNulls={false}/>
                  </LineChart>
                </ResponsiveContainer>
              ) : <NoObservations/>}
            </ChartPanel>
          </div>

          <div className="rounded-xl border border-white/10 bg-black/20 p-3">
            <div className="flex items-center gap-2 text-xs font-bold text-white">
              <Info size={14} className="text-sky-200"/> Sampling and data quality
            </div>
            <p className="mt-2 text-[11px] leading-relaxed text-white/60">
              Thermal QA-approved observations — Terra day: {result.quality.terraThermalDayAccepted}; Terra night: {result.quality.terraThermalNightAccepted}; Aqua day: {result.quality.aquaThermalDayAccepted}; Aqua night: {result.quality.aquaThermalNightAccepted}.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-white/60">
              Interior sample point: {result.samplePoint.latitude.toFixed(6)}, {result.samplePoint.longitude.toFixed(6)}. This is one MODIS pixel near the largest parcel's interior, not a farm-wide average. Terra vegetation good-QA points: {result.quality.terraVegetationAccepted}; rejected: {result.quality.terraVegetationRejected}. Aqua vegetation good-QA points: {result.quality.aquaVegetationAccepted}; rejected: {result.quality.aquaVegetationRejected}.
            </p>
            <p className="mt-2 text-[11px] leading-relaxed text-white/60">
              {result.limitations.join(" ")}
            </p>
            <div className="mt-3 flex flex-wrap gap-2 text-[10px] text-white/40">
              <span className="rounded-md bg-white/5 px-2 py-1">Terra science observations ended 1 Dec 2026; archive retained</span>
              <span className="rounded-md bg-white/5 px-2 py-1">Aqua observations can have publication delay</span>
              <span className="rounded-md bg-white/5 px-2 py-1">Missing data is not zero</span>
            </div>
          </div>
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-start gap-2 text-[10px] leading-relaxed text-white/40">
        <Clock3 size={12} className="mt-0.5 shrink-0"/>
        <span>MODIS vegetation uses 16-day composites; thermal LST is daily when clear-sky observations pass QA. Large MODIS pixels can include land outside {farmName}. Use Sentinel-2 and ground sensors for field-scale checks.</span>
      </div>
    </section>
  );
}

function MetricCard({
  icon,
  title,
  value,
  detail,
}: {
  icon: ReactNode;
  title: string;
  value: string;
  detail: string;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="flex items-center gap-2 text-[10px] font-semibold text-white/50">{icon}{title}</div>
      <div className="mt-2 text-sm font-black text-white">{value}</div>
      <div className="mt-1 text-[9px] text-white/35">{detail}</div>
    </div>
  );
}

function ChartPanel({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-white/10 bg-black/20 p-3">
      <h3 className="text-xs font-bold text-white">{title}</h3>
      <p className="mt-1 text-[10px] text-white/40">{subtitle}</p>
      <div className="mt-3">{children}</div>
    </div>
  );
}

function NoObservations() {
  return (
    <div className="flex h-[250px] flex-col items-center justify-center gap-2 text-center text-xs text-white/45">
      <Satellite size={18}/>
      No quality-approved observations for this period.
      <span className="text-[10px]">Missing or cloud-affected dates are left blank.</span>
    </div>
  );
}
