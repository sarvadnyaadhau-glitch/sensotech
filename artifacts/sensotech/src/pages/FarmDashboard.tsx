import { useState, useEffect, type FormEvent } from "react";
import { Mic, Phone, Wind, MapPin, Search, RotateCcw, ChevronLeft, Lightbulb, Info, Sun, CloudSun, Cloud, CloudFog, CloudDrizzle, CloudRain, Snowflake, CloudLightning, CircleHelp, type LucideIcon } from "lucide-react";
import { t, type Language } from "@/lib/translations";
import { useSensorData } from "@/lib/useSensorData";
import { apiFetch } from "@/lib/api-url";
import { formatWeatherNumber, getOpenMeteoForecastForLocation, type OpenMeteoForecast } from "@/lib/open-meteo";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";

interface FarmDashboardProps {
  farmId: string;
  profile: { name: string; address: string };
  onBack: () => void;
  onAIAdvisor: () => void;
  onVoiceAI: () => void;
  lang: Language;
  currentFarmName: string;
  allowLegacyMauliFeed: boolean;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

function SensorReading({
  value,
  max,
  label,
  unit,
  highlight = false,
  showProgress = true,
}: {
  value: number | null;
  max: number;
  label: string;
  unit: string;
  highlight?: boolean;
  showProgress?: boolean;
}) {
  const safeValue = value !== null && Number.isFinite(value) ? value : 0;
  const pct = showProgress ? Math.max(0, Math.min(safeValue / max, 1)) : 0;

  return (
    <div
      className="min-w-0 rounded-xl p-4"
      style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}
    >
      <p className="truncate text-[13px] leading-5" style={{ color: "var(--text-2)" }}>
        {label}
      </p>
      <p className="mt-2 flex items-baseline gap-1 leading-none">
        <span className="num text-[28px] font-medium" style={{ color: "var(--text-1)" }}>
          {value === null ? "—" : safeValue}
        </span>
        <span className="num text-xs" style={{ color: "var(--text-3)" }}>{unit}</span>
      </p>
      {showProgress && (
        <div className="mt-4 h-0.5 w-full rounded-full" style={{ background: "var(--hairline)" }}>
          <div
            className="h-full w-full origin-left rounded-full"
            style={{
              transform: `scaleX(${pct})`,
              transition: "transform 500ms var(--ease)",
              background: highlight ? "var(--accent-solid)" : "var(--text-3)",
            }}
          />
        </div>
      )}
    </div>
  );
}

interface WeatherDay {
  dayKey: string;
  icon: WeatherIconKey;
  high: number | null;
  low: number | null;
  cond: string;
  isToday: boolean;
  rainMm: number | null;
  rainProbability: number | null;
  et0Mm: number | null;
}

type WeatherIconKey = "sun" | "partly" | "cloud" | "fog" | "drizzle" | "rain" | "snow" | "storm" | "unknown";

const WEATHER_ICONS: Record<WeatherIconKey, LucideIcon> = {
  sun: Sun,
  partly: CloudSun,
  cloud: Cloud,
  fog: CloudFog,
  drizzle: CloudDrizzle,
  rain: CloudRain,
  snow: Snowflake,
  storm: CloudLightning,
  unknown: CircleHelp,
};

function wmoToWeather(code: number): { icon: WeatherIconKey; cond: string } {
  if (code === 0) return { icon: "sun", cond: "Sunny" };
  if (code === 1) return { icon: "sun", cond: "Clear" };
  if (code === 2) return { icon: "partly", cond: "Partly" };
  if (code === 3) return { icon: "cloud", cond: "Cloudy" };
  if (code === 45 || code === 48) return { icon: "fog", cond: "Foggy" };
  if (code >= 51 && code <= 55) return { icon: "drizzle", cond: "Drizzle" };
  if (code >= 61 && code <= 65) return { icon: "rain", cond: "Rainy" };
  if (code >= 71 && code <= 77) return { icon: "snow", cond: "Snow" };
  if (code >= 80 && code <= 82) return { icon: "rain", cond: "Showers" };
  if (code === 85 || code === 86) return { icon: "snow", cond: "Snow" };
  if (code === 95 || code === 96 || code === 99) return { icon: "storm", cond: "Storm" };
  return { icon: "unknown", cond: "Unknown" };
}

const AKOLA_WEATHER_LOCATION = "Akola, Maharashtra, India";
const WEATHER_LOCATION_STORAGE_KEY = "sensotech-weather-location-v1";

function getInitialWeatherLocation(): string {
  try {
    return window.localStorage.getItem(WEATHER_LOCATION_STORAGE_KEY)?.trim() || AKOLA_WEATHER_LOCATION;
  } catch {
    return AKOLA_WEATHER_LOCATION;
  }
}

function windDirectionLabel(degrees: number | null): string {
  if (degrees === null || !Number.isFinite(degrees)) return "Not available";
  const compass = ["N", "NNE", "NE", "ENE", "E", "ESE", "SE", "SSE", "S", "SSW", "SW", "WSW", "W", "WNW", "NW", "NNW"];
  const normalized = ((degrees % 360) + 360) % 360;
  return compass[Math.round(normalized / 22.5) % 16] + " · " + Math.round(normalized) + "°";
}

function windFieldNote(speed: number | null): string {
  if (speed === null || !Number.isFinite(speed)) return "Live wind information is not available for this location yet.";
  if (speed < 5) return "Very light air movement. Wind near crop height can differ from this modelled 10 m reading.";
  if (speed < 15) return "Light to moderate breeze. Check actual field conditions before any spray operation.";
  if (speed < 25) return "Breezy conditions. Take extra care about spray drift and follow the product label and local advisories.";
  return "Strong wind conditions. Avoid drift-sensitive spraying and secure loose farm covers.";
}

function mapOpenMeteoDays(forecast: OpenMeteoForecast): WeatherDay[] {
  return forecast.daily.map((day, index) => {
    const date = new Date(day.date + "T12:00:00");
    const label =
      index === 0
        ? "Today"
        : index === 1
          ? "Tmrw"
          : date.toLocaleDateString("en-IN", { weekday: "short" });
    const condition = wmoToWeather(day.weatherCode ?? -1);
    return {
      dayKey: label,
      icon: condition.icon,
      high: day.temperatureMaxC,
      low: day.temperatureMinC,
      cond: condition.cond,
      isToday: index === 0,
      rainMm: day.precipitationMm,
      rainProbability: day.precipitationProbabilityMax,
      et0Mm: day.et0Mm,
    };
  });
}

export default function FarmDashboard({
  farmId,
  profile,
  onBack,
  onAIAdvisor,
  onVoiceAI,
  lang,
  currentFarmName,
  allowLegacyMauliFeed,
  onMenuNavigate,
}: FarmDashboardProps) {
  const sensor = useSensorData(farmId, allowLegacyMauliFeed);
  const { data: sensorData } = sensor;
  const [weatherLocation, setWeatherLocation] = useState(getInitialWeatherLocation);
  const [weatherLocationInput, setWeatherLocationInput] = useState(weatherLocation);
  const [weatherForecast, setWeatherForecast] = useState<OpenMeteoForecast | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(true);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const weatherDays = weatherForecast ? mapOpenMeteoDays(weatherForecast) : [];

  const saveWeatherLocation = (nextLocation: string) => {
    const normalized = nextLocation.trim();
    if (!normalized) return;
    setWeatherLocationInput(normalized);
    setWeatherLocation(normalized);
    try {
      window.localStorage.setItem(WEATHER_LOCATION_STORAGE_KEY, normalized);
    } catch {
      // The weather selection still works for this session when storage is unavailable.
    }
  };

  const submitWeatherLocation = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    saveWeatherLocation(weatherLocationInput);
  };

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setWeatherLoading(true);
      setWeatherError(null);
      setWeatherForecast(null);
      try {
        const forecast = await getOpenMeteoForecastForLocation(weatherLocation, 5);
        if (!cancelled) {
          setWeatherForecast(forecast);
          setWeatherLocationInput(forecast.location.name);
          try {
            window.localStorage.setItem(WEATHER_LOCATION_STORAGE_KEY, weatherLocation);
          } catch {
            // Local storage is optional; forecast data remains usable.
          }
        }
      } catch (error) {
        if (!cancelled) {
          setWeatherError(error instanceof Error ? error.message : "Weather data is temporarily unavailable.");
        }
      } finally {
        if (!cancelled) setWeatherLoading(false);
      }
    }
    void load();

    // Refresh at midnight so the rolling forecast window advances automatically.
    const now = new Date();
    const msUntilMidnight =
      new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1).getTime() -
      now.getTime();
    const midnightTimer = window.setTimeout(() => {
      void load();
    }, msUntilMidnight);

    return () => {
      cancelled = true;
      window.clearTimeout(midnightTimer);
    };
  }, [weatherLocation]);
  const speak = (text: string) => {
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
    window.speechSynthesis.speak(utter);
  };
  const startListening = () => {
    const SR = window.SpeechRecognition ?? window.webkitSpeechRecognition;
    if (!SR) {
      alert("Speech Recognition not supported");
      return;
    }

    const recognition = new SR();
    recognition.continuous = true;
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    recognition.lang =
      lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";

    recognition.onresult = async (event: SpeechRecognitionEvent) => {
      const question = event.results[0][0].transcript;
      if (!callLanguage) {
        const q = question.toLowerCase();

        if (q.includes("hindi")) {
          setCallLanguage("hi");
          speak("ठीक है, अब मैं हिंदी में बात करूंगी। आपका प्रश्न क्या है?");
          return;
        }

        if (q.includes("marathi")) {
          setCallLanguage("mr");
          speak("ठीक आहे, आता मी मराठीत बोलेन. तुमचा प्रश्न काय आहे?");
          return;
        }

        if (q.includes("english")) {
          setCallLanguage("en");
          speak("Okay, I will speak in English. What is your question?");
          return;
        }

        speak("Please say Hindi, Marathi or English.");
        return;
      }

      try {
        const resp = await apiFetch("/api/farm-ai/ask", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            question,
            language: callLanguage || lang,
            farmId,
            farmName: currentFarmName,
            farmLocation: AKOLA_WEATHER_LOCATION,
            sensorStatus: {
              status: sensor.status,
              isFresh: sensor.isFresh,
              isDemoFallback: sensor.isDemoFallback,
              lastUpdatedAt: sensor.lastUpdatedAt?.toISOString() ?? null,
            },
            sensorData,
          }),
        });

        const json = await resp.json();
        speak(json.answer || "Mujhe jawab nahi mila");
      } catch {
        speak("Server error aaya hai");
      }
    };

    recognition.onerror = () => {};
  };
  const [connectingExpert, setConnectingExpert] = useState(false);
  const [callLanguage, setCallLanguage] = useState("");
  const handleExpertCall = () => {
    setConnectingExpert(true);
    const msg =
      "Welcome to Senso Tech Expert Support. Please choose your language. Hindi, Marathi or English.";
    speak(msg);
    window.speechSynthesis.cancel();

    const utter = new SpeechSynthesisUtterance(msg);

    utter.onend = () => {
      startListening();
    };

    window.speechSynthesis.speak(utter);

    // setTimeout(() => {
    //   startListening();
    // }, 3000);
  };

  return (
    <div
      className="sens-app-screen sens-app-dashboard relative min-h-screen flex flex-col"
      style={{ background: "var(--surface-page)" }}
    >

      <div className="sens-app-inner relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <div
          className="sens-app-header flex items-center gap-3 px-4 py-4"
          style={{ borderBottom: "1px solid var(--hairline)" }}
        >
          <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
          <button
            onClick={onBack}
            aria-label="Back"
            className="w-9 h-9 rounded-lg flex items-center justify-center transition-colors hover:bg-white/5"
            style={{ border: "1px solid var(--hairline)", color: "var(--text-2)" }}
          >
            <ChevronLeft size={18} strokeWidth={1.5} />
          </button>
          <div className="flex-1">
            <h1 className="text-xl font-medium leading-7" style={{ color: "var(--text-1)" }}>
              {currentFarmName} {t(lang, "dashboard")}
            </h1>
          </div>
          <div className="flex max-w-[42%] items-center gap-1.5">
            <span className={`live-dot ${sensor.isFresh ? "" : "live-dot--stale"}`} />
            <span className="text-right text-xs text-white/70">
              {sensor.isFresh
                ? t(lang, "liveSensors")
                : sensor.isDemoFallback
                  ? (lang === "hi" ? "डेमो वैल्यू — असली नहीं" : lang === "mr" ? "डेमो मूल्य — खरे नाही" : "Demo values — not real")
                  : sensor.status === "loading"
                    ? "Checking sensor…"
                    : sensor.message}
            </span>
          </div>
        </div>

        {/* Content */}
        <div className="sens-app-content sens-dashboard-content sens-app-content--bottom-nav flex-1 px-4 pt-4 pb-28 overflow-y-auto">
          {/* Weather */}
          <div className="sens-dashboard-section sens-dashboard-weather mb-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-base font-medium text-white">
                {lang === "hi" ? "5-दिन का मौसम" : lang === "mr" ? "५-दिवसांचे हवामान" : "5-day weather"}
              </h2>
              <div className="flex items-center gap-1.5">
                <span className="live-dot live-dot--stale" />
                <span className="text-white/55 text-xs">{weatherForecast?.location.name || weatherLocation}{weatherForecast?.isStale ? " · saved forecast" : ""}</span>
              </div>
            </div>

            <form onSubmit={submitWeatherLocation} className="mb-3 flex flex-col gap-2 sm:flex-row">
              <label className="sr-only" htmlFor="sens-weather-location">Weather location</label>
              <div className="relative min-w-0 flex-1">
                <MapPin size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-white/40" />
                <input
                  id="sens-weather-location"
                  type="search"
                  value={weatherLocationInput}
                  onChange={(event) => setWeatherLocationInput(event.target.value)}
                  placeholder="City or town"
                  maxLength={100}
                  className="h-11 w-full rounded-xl border border-white/10 bg-[#19191b] pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-[#4cc38a]"
                />
              </div>
              <button
                type="submit"
                disabled={weatherLoading || !weatherLocationInput.trim()}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] bg-[#4cc38a] px-4 text-sm font-medium text-[#0f0f10] transition-colors hover:bg-[#5ccf98] disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search size={15} />
                {weatherLoading ? "Loading…" : "Update location"}
              </button>
              {weatherLocation !== AKOLA_WEATHER_LOCATION && (
                <button
                  type="button"
                  onClick={() => saveWeatherLocation(AKOLA_WEATHER_LOCATION)}
                  className="inline-flex h-11 items-center justify-center gap-2 rounded-[10px] border border-white/10 px-3 text-xs font-medium text-white/65"
                >
                  <RotateCcw size={13} /> Akola
                </button>
              )}
            </form>

            <div className="sens-weather-days flex gap-2 overflow-x-auto pb-1">
              {weatherLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div key={i} className="weather-card flex-shrink-0">
                      <div className="w-8 h-2 rounded bg-white/10 mb-2" />
                      <div className="w-8 h-7 rounded bg-white/10 mb-2" />
                      <div className="w-6 h-3 rounded bg-white/10 mb-1" />
                      <div className="w-6 h-2 rounded bg-white/10" />
                    </div>
                  ))
                : weatherDays.map((day) => (
                    <div
                      key={day.dayKey}
                      className="weather-card flex-shrink-0"
                      style={{
                        background: day.isToday ? "var(--surface-raised)" : "var(--surface-card)",
                        borderColor: day.isToday ? "rgba(237, 237, 237, 0.16)" : "var(--hairline)",
                      }}
                    >
                      <p className="mb-2 text-xs" style={{ color: day.isToday ? "var(--text-1)" : "var(--text-3)" }}>
                        {day.dayKey}
                      </p>
                      {(() => {
                        const Icon = WEATHER_ICONS[day.icon];
                        return <Icon size={22} strokeWidth={1.5} className="mx-auto mb-2" style={{ color: "var(--text-2)" }} />;
                      })()}
                      <p className="num text-sm font-medium text-white">
                        {formatWeatherNumber(day.high, "°")}
                      </p>
                      <p className="num text-xs" style={{ color: "var(--text-3)" }}>{formatWeatherNumber(day.low, "°")}</p>
                      <p className="mt-1 text-xs" style={{ color: "var(--text-2)" }}>
                        {day.cond}
                      </p>
                    </div>
                  ))}
            </div>
            {weatherForecast && (
              <div className="mt-3 rounded-xl p-3" style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wind size={16} strokeWidth={1.5} style={{ color: "var(--text-2)" }} />
                    <h3 className="text-sm font-medium text-white">Wind</h3>
                  </div>
                  <span className="text-xs text-white/55">Modelled wind at 10 m</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Wind speed", value: formatWeatherNumber(weatherForecast.current.windSpeedKmh, " km/h") },
                    { label: "Wind direction", value: windDirectionLabel(weatherForecast.current.windDirectionDeg) },
                    { label: "Wind gusts", value: formatWeatherNumber(weatherForecast.current.windGustsKmh, " km/h") },
                    { label: "Cloud cover (now)", value: formatWeatherNumber(weatherForecast.current.cloudCoverPercent, "%") },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg bg-[#232325] px-3 py-2.5">
                      <p className="text-xs text-white/55">{item.label}</p>
                      <p className="num mt-1 text-sm font-medium text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-xs leading-relaxed text-white/60">
                  {windFieldNote(weatherForecast.current.windSpeedKmh)} Wind speed at crop height may differ from this regional model estimate.
                </p>
                <p className="mt-2 text-xs leading-relaxed text-white/55">
                  {lang === "hi"
                    ? "दैनिक आइकन उस दिन का पूर्वानुमान दिखाते हैं; बादलों का प्रतिशत वर्तमान मॉडल रीडिंग है।"
                    : lang === "mr"
                      ? "दैनिक चिन्ह त्या दिवसाचा अंदाज दाखवतात; ढगांचे प्रमाण सध्याचे मॉडेल रीडिंग आहे."
                      : "Daily icons summarize each day's forecast; cloud cover is the current model snapshot."}
                </p>
              </div>
            )}

            {weatherError && !weatherLoading && (
              <div className="mt-3 rounded-xl border border-white/10 bg-[#19191b] px-3 py-2.5">
                <p className="text-xs text-white/80">Weather could not be loaded for “{weatherLocation}”. {weatherError}</p>
                <p className="mt-1 text-xs text-white/55">Try again later. Changing cities will not bypass a provider-wide limit. No weather values are fabricated.</p>
              </div>
            )}
            {weatherForecast && (
              <p className="mt-2 text-xs leading-relaxed text-white/45">
                {weatherForecast.provider === "MET Norway" ? (
                  <>Weather data from MET Norway (api.met.no), licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY 4.0</a>. </> 
                ) : "Weather forecast by Open-Meteo.com. "}
                {weatherForecast.isStale
                  ? "Saved forecast from " + new Date(weatherForecast.fetchedAt).toLocaleString("en-IN") + "; live refresh is unavailable. "
                  : "Forecast retrieved " + new Date(weatherForecast.fetchedAt).toLocaleString("en-IN") + ". "}
                Air-flow readings are regional model estimates, not on-field anemometer measurements.
                {weatherForecast.provider === "MET Norway"
                  ? " Daily rainfall periods crossing local midnight are apportioned across dates by duration."
                  : ""}
              </p>
            )}
          </div>

          {/* Sensor Charts - Large */}
          <div className="sens-dashboard-section sens-dashboard-sensors mb-5">
            <h2 className="text-white font-medium text-base mb-3">
              {t(lang, "sensorReadings")}
            </h2>
            <p className="mb-3 text-xs text-white/55">{sensor.message}</p>
            {sensor.isDemoFallback && (
              <p className="mb-3 rounded-lg border border-white/10 bg-[#19191b] px-3 py-2 text-xs leading-5 text-white/80">
                {lang === "hi" ? "ये केवल अस्थायी डेमो नंबर हैं। असली सेंसर डेटा आते ही ये अपने-आप हट जाएंगे।" : lang === "mr" ? "हे फक्त तात्पुरते डेमो आकडे आहेत. खरा सेन्सर डेटा आला की ते आपोआप हटतील." : "Temporary demo values only. They will disappear automatically when real sensor readings arrive."}
              </p>
            )}
            <div className="sens-sensor-grid grid grid-cols-2 gap-3 sm:grid-cols-4">
              <SensorReading value={sensorData.moisture} max={100} highlight label={t(lang, "soilMoisture")} unit="%" />
              <SensorReading value={sensorData.ph} max={14} label={t(lang, "phValue")} unit="pH" />
              <SensorReading value={sensorData.temperature} max={60} label="Temperature" unit="°C" />
              <SensorReading value={sensorData.ec} max={3000} label="EC" unit="µS/cm" />
              <SensorReading value={sensorData.nitrogen} max={200} label={t(lang, "nitrogen")} unit="sensor" />
              <SensorReading value={sensorData.phosphorus} max={500} label="Phosphorus" unit="sensor" />
              <SensorReading value={sensorData.potassium} max={500} label="Potassium" unit="sensor" />
              <SensorReading
                value={sensorData.salinity}
                max={1}
                label={lang === "hi" ? "लवणता" : lang === "mr" ? "क्षारता" : "Salinity"}
                unit="sensor"
                showProgress={false}
              />
            </div>
          </div>

          {/* Pump Control */}
          <div className="sens-dashboard-section sens-dashboard-pump mb-5">
            <h2 className="text-white font-medium text-base mb-3">
              {lang === "hi" ? "पंप की स्थिति" : lang === "mr" ? "पंपाची स्थिती" : "Pump status"}
            </h2>
            <div
              className="rounded-xl p-4"
              style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="font-medium text-white">
                    {lang === "hi" ? "पंप कनेक्शन" : lang === "mr" ? "पंप कनेक्शन" : "Pump connection"}
                  </p>
                  <p className="text-white/50 text-xs mt-0.5">
                    {lang === "hi" ? "पंप कंट्रोल अभी कनेक्ट नहीं है" : lang === "mr" ? "पंप नियंत्रण अजून जोडलेले नाही" : "Pump control is not connected"}
                  </p>
                </div>
                <span className="num text-xs text-white/55">
                  {lang === "hi" ? "केवल जानकारी" : lang === "mr" ? "फक्त माहिती" : "Read-only"}
                </span>
              </div>
              <div className="flex items-center gap-2 rounded-lg p-3" style={{ background: "var(--surface-raised)" }}>
                <Info size={16} strokeWidth={1.5} style={{ color: "var(--text-3)" }} />
                <p className="text-white/60 text-xs">
                  {lang === "hi" ? "यह स्क्रीन पंप को चालू या बंद नहीं करती।" : lang === "mr" ? "ही स्क्रीन पंप चालू किंवा बंद करत नाही." : "This screen does not switch the physical pump."}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Dashboard Bottom Navigation */}
        <div
          className="sens-app-bottom-nav bottom-nav fixed bottom-0 left-0 right-0 flex items-center justify-between px-6 py-3"
          style={{ background: "var(--surface-deep)", borderTop: "1px solid var(--hairline)" }}
        >
          {/* AI Suggestions */}
          <button
            onClick={onAIAdvisor}
            className="flex flex-col items-center gap-1 py-1 px-3"
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors hover:bg-white/5"
              style={{ border: "1px solid var(--hairline)", color: "var(--text-2)" }}
            >
              <Lightbulb size={20} strokeWidth={1.5} />
            </div>
            <span className="text-xs" style={{ color: "var(--text-2)" }}>
              {t(lang, "aiSuggestions")}
            </span>
          </button>

          {/* Voice AI Mic: the primary action, so it takes the accent */}
          <button
            onClick={onVoiceAI}
            className="flex flex-col items-center gap-1 py-1"
          >
            <div
              className="w-14 h-14 rounded-full flex items-center justify-center relative transition-colors"
              style={{ background: "var(--accent-solid)", color: "#0f0f10" }}
            >
              <Mic size={24} strokeWidth={1.75} />
            </div>
            <span className="text-xs" style={{ color: "var(--text-2)" }}>{t(lang, "voiceAI")}</span>
          </button>

          {/* Expert Call */}
          <button
            onClick={handleExpertCall}
            className="flex flex-col items-center gap-1 py-1 px-3"
          >
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center transition-colors hover:bg-white/5"
              style={{ border: "1px solid var(--hairline)", color: "var(--text-2)" }}
            >
              {connectingExpert ? (
                <div className="w-5 h-5 rounded-full border-2 border-[#4cc38a] border-t-transparent animate-spin" />
              ) : (
                <Phone size={20} strokeWidth={1.5} />
              )}
            </div>
            <span className="text-xs text-center leading-tight" style={{ color: "var(--text-2)" }}>
              {connectingExpert
                ? t(lang, "connectingExpert").split("...")[0] + "..."
                : t(lang, "expertCall")}
            </span>
          </button>
        </div>

        {/* Expert Connecting Popup */}
        {/* Expert Connecting Popup */}
        {connectingExpert && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            onClick={() => setConnectingExpert(false)}
          >
            <div className="absolute inset-0 bg-black/60" />
            <div
              className="relative rounded-2xl p-8 text-center w-full max-w-xs"
              onClick={(e) => e.stopPropagation()}
              style={{ background: "var(--surface-card)", border: "1px solid var(--hairline)" }}
            >
              <div className="relative w-16 h-16 mx-auto mb-4">
                <div className="w-16 h-16 rounded-full flex items-center justify-center" style={{ background: "var(--surface-raised)", color: "var(--accent-solid)" }}>
                  <Phone size={26} strokeWidth={1.5} />
                </div>
                <span className="mic-pulse absolute inset-0 rounded-full" />
              </div>
              <p className="text-lg font-medium text-white mb-1">SENSOTECH Expert</p>
              <p className="text-white text-sm mt-2">SENSOTECH AI is calling</p>
              <p className="text-white/60 text-sm mb-4">
                {t(lang, "connectingExpert")}
              </p>
              <button
                onClick={startListening}
                aria-label="Start voice"
                className="mt-4 w-14 h-14 rounded-full flex items-center justify-center mx-auto transition-colors"
                style={{ background: "var(--accent-solid)", color: "#0f0f10" }}
              >
                <Mic size={24} strokeWidth={1.75} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
