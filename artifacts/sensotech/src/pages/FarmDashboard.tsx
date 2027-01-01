import SensorScanner from "@/components/SensorScanner";
import { useState, useEffect, type FormEvent } from "react";
import { Leaf, Mic, Phone, Wind, MapPin, Search, RotateCcw } from "lucide-react";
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

function CircleProgress({
  value,
  max,
  color,
  label,
  unit,
  icon,
  stable,
  stableLabel,
}: {
  value: number | null;
  max?: number;
  color: string;
  label: string;
  unit: string;
  icon: string;
  stable?: boolean;
  stableLabel: string;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  const safeValue = value !== null && Number.isFinite(value) ? value : 0;
  const pct = max !== undefined && max > 0 ? Math.max(0, Math.min(safeValue / max, 1)) : 0;
  const filled = pct * circumference;
  const gap = circumference - filled;

  return (
    <div className="flex flex-col items-center">
      <div className="relative" style={{ width: 130, height: 130 }}>
        <svg width="130" height="130" viewBox="0 0 130 130">
          <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke="rgba(255,255,255,0.07)"
            strokeWidth="11"
          />
          {max !== undefined && <circle
            cx="65"
            cy="65"
            r={radius}
            fill="none"
            stroke={color}
            strokeWidth="11"
            strokeLinecap="round"
            strokeDasharray={`${filled} ${gap}`}
            className="progress-ring-circle"
            style={{ filter: `drop-shadow(0 0 8px ${color}90)` }}
          />}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-2xl">{icon}</span>
          <span className="text-white font-black text-lg leading-none mt-0.5">
            {value === null ? "—" : safeValue}
          </span>
          <div className="flex items-center justify-center gap-1">
            <span className="text-white/50 text-xs">{unit}</span>
            {stable && <span className="inline-flex items-center gap-0.5 rounded-full bg-green-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-green-300" aria-label={stableLabel}>
              <span aria-hidden="true">✓</span> {stableLabel}
            </span>}
          </div>
        </div>
      </div>
      <span className="text-white/70 text-xs mt-2 text-center font-medium leading-tight">
        {label}
      </span>
    </div>
  );
}

interface WeatherDay {
  dayKey: string;
  icon: string;
  high: number | null;
  low: number | null;
  cond: string;
  isToday: boolean;
  rainMm: number | null;
  rainProbability: number | null;
  et0Mm: number | null;
}

function wmoToWeather(code: number): { icon: string; cond: string } {
  if (code === 0) return { icon: "☀️", cond: "Sunny" };
  if (code === 1) return { icon: "🌤️", cond: "Clear" };
  if (code === 2) return { icon: "⛅", cond: "Partly" };
  if (code === 3) return { icon: "☁️", cond: "Cloudy" };
  if (code === 45 || code === 48) return { icon: "🌫️", cond: "Foggy" };
  if (code >= 51 && code <= 55) return { icon: "🌦️", cond: "Drizzle" };
  if (code >= 61 && code <= 65) return { icon: "🌧️", cond: "Rainy" };
  if (code >= 71 && code <= 77) return { icon: "❄️", cond: "Snow" };
  if (code >= 80 && code <= 82) return { icon: "🌧️", cond: "Showers" };
  if (code === 85 || code === 86) return { icon: "🌨️", cond: "Snow" };
  if (code === 95 || code === 96 || code === 99) return { icon: "⛈️", cond: "Storm" };
  return { icon: "❔", cond: "Unknown" };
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
  const stableLabel = lang === "hi" || lang === "mr" ? "स्थिर" : "Stable";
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
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1587132137056-bfbf0166836e?w=1920&q=80')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
              }}
    >
      <div
        className="absolute inset-0"
        style={{ background: "rgba(0, 8, 0, 0.72)" }}
      />

      <div className="sens-app-inner relative z-10 flex flex-col min-h-screen">
        {/* Header */}
        <div
          className="sens-app-header flex items-center gap-3 px-4 py-4"
          style={{ borderBottom: "1px solid rgba(74, 222, 128, 0.15)" }}
        >
          <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
          <button
            onClick={onBack}
            className="w-9 h-9 rounded-full flex items-center justify-center"
            style={{
              background: "rgba(74, 222, 128, 0.12)",
              border: "1px solid rgba(74, 222, 128, 0.3)",
            }}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#4ade80"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polyline points="15 18 9 12 15 6" />
            </svg>
          </button>
          <div className="flex-1">
            <div className="flex items-center gap-2">
              <Leaf size={14} color="#4ade80" />
              <span className="text-white/60 text-xs font-bold tracking-widest">
                SENSOTECH
              </span>
            </div>
            <h1 className="text-white font-black text-xl">
              {currentFarmName} {t(lang, "dashboard")}
            </h1>
          </div>
          <span className="shrink-0 text-xs font-semibold text-green-200">
            {sensor.isFresh ? t(lang, "liveSensors") : sensor.isDemoFallback ? (lang === "en" ? "Demo" : "डेमो") : sensor.sensorId ? "#" + sensor.sensorId : ""}
          </span>
        </div>

        {/* Content */}
        <div className="sens-app-content sens-dashboard-content sens-app-content--bottom-nav flex-1 px-4 pt-4 pb-28 overflow-y-auto">
          {/* Weather */}
          <div className="sens-dashboard-section sens-dashboard-weather mb-5">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-white font-bold text-base">
                {lang === "hi" ? "5-दिन का मौसम" : lang === "mr" ? "५-दिवसांचे हवामान" : "5-day weather"}
              </h2>
              <div className="flex items-center gap-1.5">
                <div className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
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
                  placeholder="Enter city or town, e.g. Akola or Nagpur"
                  maxLength={100}
                  className="h-11 w-full rounded-xl border border-white/10 bg-black/30 pl-9 pr-3 text-sm text-white outline-none placeholder:text-white/35 focus:border-emerald-400/50"
                />
              </div>
              <button
                type="submit"
                disabled={weatherLoading || !weatherLocationInput.trim()}
                aria-busy={weatherLoading}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl border border-emerald-400/30 bg-emerald-400/10 px-4 text-sm font-semibold text-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Search size={15} />
                {weatherLoading ? "Loading…" : "Update location"}
              </button>
              {weatherLocation !== AKOLA_WEATHER_LOCATION && (
                <button
                  type="button"
                  onClick={() => saveWeatherLocation(AKOLA_WEATHER_LOCATION)}
                  className="sens-secondary-button sens-secondary-button--compact inline-flex h-11 items-center justify-center gap-2 rounded-xl px-3 text-xs font-medium"
                >
                  <RotateCcw size={13} /> Akola
                </button>
              )}
            </form>

            <div className="sens-weather-days flex gap-2 overflow-x-auto pb-1">
              {weatherLoading
                ? Array.from({ length: 5 }).map((_, i) => (
                    <div
                      key={i}
                      className="weather-card flex-shrink-0 animate-pulse"
                      style={{
                        background: "rgba(0,20,0,0.4)",
                        border: "1px solid rgba(74,222,128,0.1)",
                      }}
                    >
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
                        background: day.isToday
                          ? "rgba(74, 222, 128, 0.15)"
                          : "rgba(0, 20, 0, 0.5)",
                        border: day.isToday
                          ? "1px solid rgba(74, 222, 128, 0.45)"
                          : "1px solid rgba(74, 222, 128, 0.15)",
                      }}
                    >
                      <p
                        className="font-bold mb-1"
                        style={{
                          fontSize: "10px",
                          color: day.isToday
                            ? "#4ade80"
                            : "rgba(255,255,255,0.5)",
                        }}
                      >
                        {day.dayKey}
                      </p>
                      <div className="text-2xl mb-1">{day.icon}</div>
                      <p className="text-white font-bold text-sm">
                        {formatWeatherNumber(day.high, "°")}
                      </p>
                      <p className="text-white/40 text-xs">{formatWeatherNumber(day.low, "°")}</p>
                      <p
                        className="text-xs mt-1"
                        style={{
                          color: day.isToday
                            ? "#86efac"
                            : "rgba(134,239,172,0.7)",
                        }}
                      >
                        {day.cond}
                      </p>
                    </div>
                  ))}
            </div>
            {weatherForecast && (
              <div className="mt-3 rounded-xl border border-sky-300/20 bg-sky-400/[0.06] p-3">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Wind size={17} className="text-sky-200" />
                    <h3 className="text-sm font-bold text-white">Air flow · Wind</h3>
                  </div>
                  <span className="text-[10px] text-white/40">Modelled wind at 10 m</span>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {[
                    { label: "Wind speed", value: formatWeatherNumber(weatherForecast.current.windSpeedKmh, " km/h") },
                    { label: "Wind direction", value: windDirectionLabel(weatherForecast.current.windDirectionDeg) },
                    { label: "Wind gusts", value: formatWeatherNumber(weatherForecast.current.windGustsKmh, " km/h") },
                    { label: "Cloud cover (now)", value: formatWeatherNumber(weatherForecast.current.cloudCoverPercent, "%") },
                  ].map((item) => (
                    <div key={item.label} className="rounded-lg border border-white/10 bg-black/20 px-3 py-2.5">
                      <p className="text-[10px] text-white/45">{item.label}</p>
                      <p className="mt-1 text-sm font-bold text-white">{item.value}</p>
                    </div>
                  ))}
                </div>
                <p className="mt-3 text-[11px] leading-relaxed text-sky-100/65">
                  {windFieldNote(weatherForecast.current.windSpeedKmh)} Wind speed at crop height may differ from this regional model estimate.
                </p>
                <p className="mt-2 text-[10px] leading-relaxed text-white/40">
                  {lang === "hi"
                    ? "दैनिक आइकन उस दिन का पूर्वानुमान दिखाते हैं; बादलों का प्रतिशत वर्तमान मॉडल रीडिंग है।"
                    : lang === "mr"
                      ? "दैनिक चिन्ह त्या दिवसाचा अंदाज दाखवतात; ढगांचे प्रमाण सध्याचे मॉडेल रीडिंग आहे."
                      : "Daily icons summarize each day's forecast; cloud cover is the current model snapshot."}
                </p>
              </div>
            )}

            {weatherError && !weatherLoading && (
              <div className="mt-3 rounded-xl border border-amber-400/20 bg-amber-400/[0.06] px-3 py-2.5">
                <p className="text-xs text-amber-100/80">Weather could not be loaded for “{weatherLocation}”. {weatherError}</p>
                <p className="mt-1 text-[10px] text-white/45">Try again later. Changing cities will not bypass a provider-wide limit. No weather values are fabricated.</p>
              </div>
            )}
            {weatherForecast && (
              <p className="mt-2 text-[9px] leading-relaxed text-white/35">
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
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="text-white font-bold text-base">
                {t(lang, "sensorReadings")} {sensor.sensorId && <span className="text-green-300">#{sensor.sensorId}</span>}
              </h2>
              <SensorScanner key={farmId} lang={lang} pair={sensor.pair} />
            </div>
            {sensor.isDemoFallback ? (
              <p className="mb-3 rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-xs leading-5 text-amber-100">
                {lang === "hi" ? "डेमो डेटा • असली रीडिंग के लिए सेंसर का QR स्कैन करें।" : lang === "mr" ? "डेमो डेटा • खऱ्या नोंदींसाठी सेन्सरचा QR स्कॅन करा." : "Demo data • Scan your sensor QR for real readings."}
              </p>
            ) : <p className="mb-3 text-xs text-white/70">{sensor.message}</p>}
            <div
              className="rounded-2xl p-4"
              style={{
                background: "rgba(0, 15, 0, 0.6)",
                border: "1px solid rgba(74, 222, 128, 0.2)",
              }}
            >
              <div className="sens-sensor-grid grid grid-cols-2 gap-3 justify-items-center sm:grid-cols-4">
                <CircleProgress
                  value={sensorData.moisture}
                  stable={sensor.status === "live" && sensor.stableFields.moisture === true}
                  stableLabel={stableLabel}
                  max={100}
                  color="#60a5fa"
                  label={t(lang, "soilMoisture")}
                  unit="%"
                  icon="💧"
                />
                <CircleProgress
                  value={sensorData.ph}
                  stable={sensor.status === "live" && sensor.stableFields.ph === true}
                  stableLabel={stableLabel}
                  max={14}
                  color="#fde047"
                  label={t(lang, "phValue")}
                  unit="pH"
                  icon="🧪"
                />
                <CircleProgress
                  value={sensorData.phosphorus}
                  stable={sensor.status === "live" && sensor.stableFields.phosphorus === true}
                  stableLabel={stableLabel}
                  color="#c084fc"
                  label="Phosphorus"
                  unit="mg/kg"
                  icon="⚗️"
                />
                <CircleProgress
                  value={sensorData.nitrogen}
                  stable={sensor.status === "live" && sensor.stableFields.nitrogen === true}
                  stableLabel={stableLabel}
                  color="#4ade80"
                  label={t(lang, "nitrogen")}
                  unit="mg/kg"
                  icon="🌿"
                />
                <CircleProgress
                  value={sensorData.potassium}
                  stable={sensor.status === "live" && sensor.stableFields.potassium === true}
                  stableLabel={stableLabel}
                  color="#fb923c"
                  label="Potassium"
                  unit="mg/kg"
                  icon="🌾"
                />
                <CircleProgress
                  value={sensorData.temperature}
                  stable={sensor.status === "live" && sensor.stableFields.temperature === true}
                  stableLabel={stableLabel}
                  max={60}
                  color="#ef4444"
                  label="Temperature"
                  unit="°C"
                  icon="🌡️"
                />
                <CircleProgress
                  value={sensorData.ec}
                  stable={sensor.status === "live" && sensor.stableFields.ec === true}
                  stableLabel={stableLabel}
                  color="#06b6d4"
                  label="EC"
                  unit="µS/cm"
                  icon="⚡"
                />
                <CircleProgress
                  value={sensorData.salinity}
                  stable={sensor.status === "live" && sensor.stableFields.salinity === true}
                  stableLabel={stableLabel}
                  color="#a3e635"
                  label={lang === "hi" ? "लवणता" : lang === "mr" ? "क्षारता" : "Salinity"}
                  unit="ppm"
                  icon="🧂"
                />
              </div>
              {!sensor.isDemoFallback && <p className="mt-3 text-center text-[11px] leading-relaxed text-white/50">
                {lang === "hi" ? "स्थिर: 2 मिनट के भीतर लगातार 3 रीडिंग लगभग समान हैं। यह सटीकता या लैब सत्यापन का प्रमाण नहीं है।"
                  : lang === "mr" ? "स्थिर: 2 मिनिटांत सलग 3 नोंदी जवळपास समान आहेत. हे अचूकतेचे किंवा प्रयोगशाळेतील पडताळणीचे प्रमाण नाही."
                    : "Stable: 3 consecutive readings are similar within 2 minutes. This does not verify measurement accuracy."}
              </p>}
            </div>
          </div>

          {/* Pump Control */}
          <div className="sens-dashboard-section sens-dashboard-pump mb-5">
            <h2 className="text-white font-bold text-base mb-3">
              {lang === "hi" ? "पंप की स्थिति" : lang === "mr" ? "पंपाची स्थिती" : "Pump status"}
            </h2>
            <div
              className="rounded-2xl p-4"
              style={{
                background: "rgba(0, 15, 0, 0.6)",
                border: "1px solid rgba(74, 222, 128, 0.2)",
              }}
            >
              <div className="flex items-center justify-between mb-3">
                <div>
                  <p className="text-white font-bold">
                    {lang === "hi" ? "पंप कनेक्शन" : lang === "mr" ? "पंप कनेक्शन" : "Pump connection"}
                  </p>
                  <p className="text-white/50 text-xs mt-0.5">
                    {lang === "hi" ? "पंप कंट्रोल अभी कनेक्ट नहीं है" : lang === "mr" ? "पंप नियंत्रण अजून जोडलेले नाही" : "Pump control is not connected"}
                  </p>
                </div>
                <span className="rounded-full border border-amber-500/30 bg-amber-500/10 px-3 py-1 text-xs text-amber-200">
                  {lang === "hi" ? "केवल जानकारी" : lang === "mr" ? "फक्त माहिती" : "Read-only"}
                </span>
              </div>
              <div
                className="flex items-center gap-2 rounded-xl p-3"
                style={{
                  background: "rgba(74, 222, 128, 0.06)",
                  border: "1px solid rgba(74, 222, 128, 0.15)",
                }}
              >
                <span className="text-green-400">🤖</span>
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
          style={{
            background: "rgba(0, 8, 0, 0.92)",
            border: "1px solid rgba(74, 222, 128, 0.15)",
            borderBottom: "none",
          }}
        >
          {/* AI Suggestions */}
          <button
            onClick={onAIAdvisor}
            className="sens-adaptive-nav-item flex flex-col items-center justify-center gap-1 py-1 px-3"
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{
                background: "rgba(74, 222, 128, 0.1)",
                border: "1px solid rgba(74, 222, 128, 0.3)",
              }}
            >
              <span className="text-xl">💡</span>
            </div>
            <span className="text-green-300 text-xs font-medium">
              {t(lang, "aiSuggestions")}
            </span>
          </button>

          {/* Voice AI Mic */}
          <button
            onClick={onVoiceAI}
            className="sens-adaptive-nav-item flex flex-col items-center justify-center gap-1 py-1"
          >
            <div
              className="w-16 h-16 rounded-full flex items-center justify-center relative"
              style={{
                background: "linear-gradient(135deg, #15803d, #4ade80)",
                boxShadow: "0 0 20px rgba(74, 222, 128, 0.4)",
                transition: "all 0.3s",
              }}
            >
              <Mic size={26} color="white" />
            </div>
            <span className="text-white/50 text-xs">{t(lang, "voiceAI")}</span>
          </button>

          {/* Expert Call */}
          <button
            onClick={handleExpertCall}
            className="sens-adaptive-nav-item flex flex-col items-center justify-center gap-1 py-1 px-3"
          >
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center transition-all duration-300"
              style={{
                background: connectingExpert
                  ? "rgba(74, 222, 128, 0.2)"
                  : "rgba(74, 222, 128, 0.1)",
                border: `1px solid ${connectingExpert ? "rgba(74, 222, 128, 0.7)" : "rgba(74, 222, 128, 0.3)"}`,
                boxShadow: connectingExpert
                  ? "0 0 16px rgba(74,222,128,0.4)"
                  : "none",
              }}
            >
              {connectingExpert ? (
                <div className="w-5 h-5 rounded-full border-2 border-green-400 border-t-transparent animate-spin" />
              ) : (
                <Phone size={20} color="#4ade80" />
              )}
            </div>
            <span className="text-green-300 text-xs font-medium text-center leading-tight">
              {connectingExpert
                ? t(lang, "connectingExpert").split("...")[0] + "..."
                : t(lang, "expertCall")}
            </span>
          </button>
        </div>

        {/* Expert Connecting Popup */}
        {connectingExpert && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center px-4"
            onClick={() => setConnectingExpert(false)}
          >
            <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" />
            <div
              className="relative rounded-2xl p-8 text-center w-full max-w-xs"
              onClick={(e) => e.stopPropagation()}
              style={{
                background: "rgba(0, 20, 0, 0.95)",
                border: "1px solid rgba(74, 222, 128, 0.4)",
              }}
            >
              <div className="relative w-20 h-20 mx-auto mb-4">
                <div
                  className="w-20 h-20 rounded-full flex items-center justify-center"
                  style={{
                    background: "linear-gradient(135deg, #16a34a, #4ade80)",
                  }}
                >
                  <Phone size={32} color="white" />
                </div>
                <div className="absolute inset-0 rounded-full border-2 border-green-400/50 animate-ping" />
                <div
                  className="absolute inset-[-8px] rounded-full border border-green-400/30 animate-ping"
                  style={{ animationDelay: "0.3s" }}
                />
              </div>
              <p className="text-green-300 font-bold text-lg mb-1">
                SENSOTECH Expert
              </p>
              <p className="text-white text-sm mt-2">
                📞 Tring Tring... SENSOTECH AI Calling
              </p>
              <p className="text-white/60 text-sm mb-4">
                {t(lang, "connectingExpert")}
              </p>
              <button
                onClick={startListening}
                aria-label={lang === "mr" ? "आवाज सुरू करा" : lang === "hi" ? "आवाज़ शुरू करें" : "Start voice input"}
                title={lang === "mr" ? "आवाज सुरू करा" : lang === "hi" ? "आवाज़ शुरू करें" : "Start voice input"}
                className="sens-icon-button mt-4 w-16 h-16 rounded-full flex items-center justify-center"
                style={{
                  background: "linear-gradient(135deg,#15803d,#4ade80)",
                }}
              >
                <Mic size={28} color="white" />
              </button>
              <div className="flex justify-center gap-1">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="w-2 h-2 rounded-full bg-green-400 animate-bounce"
                    style={{ animationDelay: `${i * 0.15}s` }}
                  />
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
