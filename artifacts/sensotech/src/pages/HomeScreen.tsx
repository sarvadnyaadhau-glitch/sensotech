import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowLeft, Bot, Camera, ExternalLink, Home as HomeIcon, Leaf, MessageCircle, Newspaper, RefreshCw, Send, Sparkles } from "lucide-react";
import { t, type Language } from "@/lib/translations";
import { apiFetch } from "@/lib/api-url";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";

interface HomeScreenProps {
  profile: { name: string; mobile: string; address: string };
  onFarmClick: (farmName: string) => void;
  onNav: (tab: "home" | "chat" | "news") => void;
  activeNav: "home" | "chat" | "news";
  lang: Language;
  onLogout: () => void;
  isAdmin: boolean;
  currentFarmName: string;
  profileModalRequest: boolean;
  onProfileModalHandled: () => void;
  onMenuNavigate: (destination: SidebarDestination) => void;
  onOpenCamera: () => void;
}

const farms = [
  {
    id: "mauli",
    name: "Mauli Farm",
    emoji: "🍋",
    isDemo: false,
    image: "https://images.unsplash.com/photo-1587132137056-bfbf0166836e?w=800&q=80",
  },
  {
    id: "sarvadnya",
    name: "Sarvadnya Farm",
    emoji: "🍄",
    isDemo: true,
    image: "https://images.unsplash.com/photo-1504545102780-26774c1bb073?w=800&q=80",
  },
  {
    id: "kranti",
    name: "Kranti Farm",
    emoji: "🍎",
    isDemo: true,
    image: "https://images.unsplash.com/photo-1570913149827-d2ac84ab3f9a?w=800&q=80",
  },
];

export default function HomeScreen({ profile, onFarmClick, onNav, activeNav, lang, onLogout, isAdmin, currentFarmName, profileModalRequest, onProfileModalHandled, onMenuNavigate, onOpenCamera }: HomeScreenProps) {
  const [showProfile, setShowProfile] = useState(false);
  const visibleFarms = isAdmin
    ? farms
    : [{
        id: "mauli-training",
        name: "Mauli Training Farm",
        emoji: "🌱",
        isDemo: true,
        image: "https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=800&q=80",
      }];

  useEffect(() => {
    if (profileModalRequest) {
      setShowProfile(true);
      onProfileModalHandled();
    }
  }, [profileModalRequest, onProfileModalHandled]);

  return (
    <div
      className="sens-app-screen sens-app-home relative min-h-screen flex flex-col"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
              }}
    >
      <div className="absolute inset-0" style={{ background: "rgba(0, 10, 0, 0.65)" }} />

      <div className="sens-app-inner relative z-10 flex flex-col min-h-screen">
        {/* Professional Header */}
        <div
          className="sens-app-header px-5 pt-5 pb-3"
          style={{ borderBottom: "1px solid rgba(74, 222, 128, 0.15)" }}
        >
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-3">
              <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
              {/* Logo + Name */}
              <div className="flex items-center gap-2">
              <div
                className="w-9 h-9 rounded-xl flex items-center justify-center flex-shrink-0"
                style={{ background: "rgba(74, 222, 128, 0.15)", border: "1.5px solid rgba(74, 222, 128, 0.4)" }}
              >
                <Leaf size={18} color="#4ade80" />
              </div>
              <span
                className="text-xl font-black tracking-widest whitespace-nowrap"
                style={{
                  background: "linear-gradient(135deg, #4ade80, #fde047)",
                  WebkitBackgroundClip: "text",
                  WebkitTextFillColor: "transparent",
                  letterSpacing: "0.18em",
                }}
              >
                SENSOTECH
              </span>
              </div>
            </div>

            {/* Profile Icon */}
            <div className="flex items-center gap-2">

              {isAdmin && (
                <span
                  className="hidden sm:inline-flex rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wide text-yellow-200"
                  style={{ background: "rgba(250, 204, 21, 0.14)", border: "1px solid rgba(250, 204, 21, 0.35)" }}
                >
                  Admin
                </span>
              )}
              <button
                type="button"
                onClick={onOpenCamera}
                aria-label="Open SENSOTECH Camera AI"
                title="Camera AI"
                className="sens-adaptive-touch-target sens-icon-button relative flex h-10 w-10 items-center justify-center rounded-full border border-emerald-300/50 bg-emerald-400/15 text-emerald-200 shadow-[0_0_18px_rgba(52,211,153,0.16)] transition hover:bg-emerald-400/25 active:scale-95"
              >
                <Camera size={20} />
                <span className="absolute right-0.5 top-0.5 h-2 w-2 rounded-full bg-lime-300 ring-2 ring-[#061a0b]" />
              </button>
              <button
                onClick={() => setShowProfile(true)}
                className="sens-adaptive-touch-target w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg relative"
                style={{
                  background: "linear-gradient(135deg, #16a34a, #4ade80)",
                  boxShadow: "0 0 0 2px rgba(74, 222, 128, 0.4)",
                }}
              >
                {profile.name.charAt(0).toUpperCase()}
              </button>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="sens-app-content sens-app-content--bottom-nav flex-1 px-4 pt-5 pb-24 overflow-y-auto">
          {activeNav === "home" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-black text-2xl">{t(lang, "myFarms")}</h2>
                <span className="text-white/40 text-xs">
                  {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                </span>
              </div>
              <div className="sens-home-farms-grid flex flex-col gap-4">
                {visibleFarms.map((farm) => (
                  <button
                    key={farm.id}
                    onClick={() => onFarmClick(farm.id)}
                    className="farm-card w-full rounded-2xl overflow-hidden text-left"
                    style={{ height: "200px", position: "relative", border: "1px solid rgba(74, 222, 128, 0.2)" }}
                  >
                    <div
                      style={{
                        position: "absolute",
                        inset: 0,
                        backgroundImage: `url('${farm.image}')`,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    />
                    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(to top, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.2) 60%, transparent 100%)" }} />
                    <div className="absolute inset-0 flex flex-col justify-end p-4">
                      <div className="flex items-center justify-between">
                        <div>
                          <div className="flex items-center gap-2 mb-1">
                            <span className="text-2xl">{farm.emoji}</span>
                            <span
                              className="text-xs px-2 py-0.5 rounded-full font-bold text-white/90"
                              style={{ background: "rgba(0,0,0,0.5)", border: "1px solid rgba(255,255,255,0.2)" }}
                            >
                              {farm.isDemo
                                ? lang === "hi" ? "डेमो खेत" : lang === "mr" ? "डेमो शेत" : "Demo farm"
                                : lang === "hi" ? "मुख्य खेत" : lang === "mr" ? "मुख्य शेत" : "Primary farm"}
                            </span>
                          </div>
                          <h3 className="text-white font-black text-xl" style={{ textShadow: "0 2px 10px rgba(0,0,0,0.8)" }}>
                            {farm.name}
                          </h3>
                          <p className="text-white/70 text-sm">
                            {farm.isDemo
                              ? lang === "hi" ? "डेमो खेत — लाइव सेंसर नहीं जुड़ा" : lang === "mr" ? "डेमो शेत — थेट सेन्सर जोडलेला नाही" : "Demo farm — no live sensor assigned"
                              : lang === "hi" ? "सेंसर रीडिंग केवल ताज़ा होने पर दिखाई जाएगी" : lang === "mr" ? "सेन्सर रीडिंग नवीन असल्यावरच दाखवली जाईल" : "Sensor readings appear only when recent and verified"}
                          </p>
                        </div>
                        <div
                          className="w-10 h-10 rounded-full flex items-center justify-center"
                          style={{ background: "rgba(74, 222, 128, 0.2)", border: "1px solid rgba(74, 222, 128, 0.5)" }}
                        >
                          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#4ade80" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
                            <polyline points="9 18 15 12 9 6" />
                          </svg>
                        </div>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </>
          )}
          {activeNav === "chat" && <CommunityChat lang={lang} />}
          {activeNav === "news" && <FarmingNews lang={lang} />}
        </div>

        {/* Bottom Navigation */}
        <nav
          aria-label="Home sections"
          className="sens-app-bottom-nav sens-home-bottom-nav fixed bottom-0 left-0 right-0"
        >
          <button
            type="button"
            onClick={() => onNav("chat")}
            aria-pressed={activeNav === "chat"}
            className={"sens-adaptive-nav-item sens-bottom-nav-item" + (activeNav === "chat" ? " is-active" : "")}
          >
            <span className="sens-bottom-nav-icon"><MessageCircle size={19} strokeWidth={1.9} aria-hidden="true" /></span>
            <span className="sens-bottom-nav-label">{t(lang, "community")}</span>
          </button>
          <button
            type="button"
            onClick={() => onNav("home")}
            aria-pressed={activeNav === "home"}
            className={"sens-adaptive-nav-item sens-bottom-nav-item" + (activeNav === "home" ? " is-active" : "")}
          >
            <span className="sens-bottom-nav-icon"><HomeIcon size={19} strokeWidth={1.9} aria-hidden="true" /></span>
            <span className="sens-bottom-nav-label">{t(lang, "home")}</span>
          </button>
          <button
            type="button"
            onClick={() => onNav("news")}
            aria-pressed={activeNav === "news"}
            className={"sens-adaptive-nav-item sens-bottom-nav-item" + (activeNav === "news" ? " is-active" : "")}
          >
            <span className="sens-bottom-nav-icon"><Newspaper size={19} strokeWidth={1.9} aria-hidden="true" /></span>
            <span className="sens-bottom-nav-label">{t(lang, "news")}</span>
          </button>
        </nav>
      </div>

      {/* Profile Popup */}
      {showProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowProfile(false)} />
          <div className="relative w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(5, 20, 5, 0.95)", border: "1px solid rgba(74, 222, 128, 0.3)" }}>
            <button onClick={() => setShowProfile(false)} className="sens-adaptive-touch-target sens-icon-button absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white" style={{ background: "rgba(255,255,255,0.05)" }}>✕</button>
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white mb-3" style={{ background: "linear-gradient(135deg, #16a34a, #4ade80)" }}>
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <h3 className="text-white font-bold text-xl">{profile.name}</h3>
              <p className="text-green-300 text-sm">{profile.mobile}</p>
            </div>
            <div className="flex flex-col gap-3 mb-5">
              {[
                { label: t(lang, "address"), value: profile.address || "Add your farm location" },
                { label: "Serial No", value: "001", valueColor: "#4ade80" },
                { label: "Status", value: "Active ●", valueColor: "#4ade80" },
                  ...(isAdmin ? [{ label: "Role", value: "Administrator", valueColor: "#fde047" }] : []),
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between rounded-xl p-3" style={{ background: "rgba(74, 222, 128, 0.05)", border: "1px solid rgba(74, 222, 128, 0.1)" }}>
                  <span className="text-white/50 text-sm">{row.label}</span>
                  <span className="text-sm font-medium" style={{ color: row.valueColor ?? "white" }}>{row.value}</span>
                </div>
              ))}
            </div>
            <button className="sens-secondary-button w-full py-3 rounded-xl font-bold text-sm transition-all" style={{ background: "rgba(74, 222, 128, 0.08)", border: "1px solid rgba(74, 222, 128, 0.2)" }}>
              {t(lang, "editProfile")}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="w-full py-3 rounded-xl font-bold text-red-200/80 text-sm transition-all hover:text-red-100"
              style={{ background: "rgba(239, 68, 68, 0.08)", border: "1px solid rgba(239, 68, 68, 0.2)" }}
            >
              Sign out
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function CommunityChat({ lang }: { lang: Language }) {
  return (
    <div className="rounded-2xl border border-green-800/40 bg-green-950/20 p-5">
      <h2 className="mb-2 text-white font-black text-xl">{t(lang, "communityFeed")}</h2>
      <p className="text-sm leading-6 text-white/60">
        {lang === "hi"
          ? "अभी कोई सत्यापित किसान पोस्ट उपलब्ध नहीं है। किसान पोस्ट आने पर वे यहाँ दिखाई देंगी।"
          : lang === "mr"
            ? "सध्या कोणतीही पडताळलेली शेतकरी पोस्ट उपलब्ध नाही. पोस्ट आल्यावर त्या येथे दिसतील."
            : "There are no verified farmer posts yet. Real community posts will appear here when they are available."}
      </p>
    </div>
  );
}

interface FarmingNewsItem {
  id: string;
  videoId: string;
  title: string;
  summary: string;
  source: string;
  category: string;
  url: string;
  thumbnailUrl: string;
  publishedAt: string | null;
}

interface FarmingNewsResponse {
  items: FarmingNewsItem[];
  fetchedAt: string | null;
  isStale: boolean;
  isPartial: boolean;
}

const NEWS_COPY: Record<
  Language,
  {
    latest: string;
    refresh: string;
    loading: string;
    error: string;
    retry: string;
    empty: string;
    watchVideo: string;
    dateUnavailable: string;
    updated: string;
    stale: string;
    partial: string;
  }
> = {
  en: {
    latest: "Latest agriculture updates",
    refresh: "Refresh",
    loading: "Loading real agriculture news...",
    error: "News is temporarily unavailable. Please try again.",
    retry: "Try again",
    empty: "No recent agriculture stories are available right now.",
    watchVideo: "Watch on YouTube",
    dateUnavailable: "Publication date unavailable",
    updated: "Last checked",
    stale: "News sources are temporarily unavailable. Showing the last successful update.",
    partial: "Some news sources could not be reached. Showing the available stories.",
  },
  mr: {
    latest: "शेतीविषयक ताज्या बातम्या",
    refresh: "रीफ्रेश",
    loading: "खऱ्या शेती बातम्या आणत आहोत...",
    error: "बातम्या सध्या उपलब्ध नाहीत. पुन्हा प्रयत्न करा.",
    retry: "पुन्हा प्रयत्न करा",
    empty: "सध्या नवीन शेती बातम्या उपलब्ध नाहीत.",
    watchVideo: "YouTube वर पाहा",
    dateUnavailable: "प्रकाशन तारीख उपलब्ध नाही",
    updated: "शेवटचे तपासले",
    stale: "बातमी स्रोत सध्या उपलब्ध नाहीत. शेवटचे यशस्वी अपडेट दाखवत आहोत.",
    partial: "काही बातमी स्रोत उपलब्ध नाहीत. उपलब्ध बातम्या दाखवत आहोत.",
  },
  hi: {
    latest: "खेती की ताज़ा खबरें",
    refresh: "रिफ्रेश",
    loading: "असली कृषि समाचार लोड हो रहे हैं...",
    error: "समाचार अभी उपलब्ध नहीं हैं। कृपया फिर कोशिश करें।",
    retry: "फिर कोशिश करें",
    empty: "अभी कोई नई कृषि खबर उपलब्ध नहीं है।",
    watchVideo: "YouTube पर देखें",
    dateUnavailable: "प्रकाशन की तारीख उपलब्ध नहीं",
    updated: "आखिरी बार जाँचा गया",
    stale: "समाचार स्रोत अभी उपलब्ध नहीं हैं। पिछला सफल अपडेट दिखाया जा रहा है।",
    partial: "कुछ समाचार स्रोत उपलब्ध नहीं हैं। उपलब्ध खबरें दिखाई जा रही हैं।",
  },
};

function FarmingNews({ lang }: { lang: Language }) {
  const copy = NEWS_COPY[lang];
  const locale = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
  const [items, setItems] = useState<FarmingNewsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [fetchedAt, setFetchedAt] = useState<string | null>(null);
  const [isStale, setIsStale] = useState(false);
  const [isPartial, setIsPartial] = useState(false);
  const [showBriefing, setShowBriefing] = useState(false);

  const loadNews = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError("");

    try {
      const response = await apiFetch(
        forceRefresh ? "/api/news?refresh=1" : "/api/news",
        {
          method: "GET",
          headers: { Accept: "application/json" },
          cache: "no-store",
        },
      );
      const payload = (await response.json()) as FarmingNewsResponse & {
        error?: string;
      };

      if (!response.ok) {
        throw new Error(payload.error || copy.error);
      }

      setItems(Array.isArray(payload.items) ? payload.items : []);
      setFetchedAt(payload.fetchedAt ?? null);
      setIsStale(Boolean(payload.isStale));
      setIsPartial(Boolean(payload.isPartial));
    } catch {
      setError(copy.error);
    } finally {
      setLoading(false);
    }
  }, [copy.error]);

  useEffect(() => {
    void loadNews();
  }, [loadNews]);

  const formattedUpdateTime = fetchedAt
    ? new Date(fetchedAt).toLocaleString(locale, {
        day: "numeric",
        month: "short",
        hour: "numeric",
        minute: "2-digit",
      })
    : null;

  return (
    <div>
      {showBriefing ? (
        <TodayNewsBriefing lang={lang} onBack={() => setShowBriefing(false)} />
      ) : (
        <>
      <button
        type="button"
        onClick={() => setShowBriefing(true)}
        className="sens-primary-button w-full rounded-2xl p-4 mb-4 text-left transition-all hover:border-green-300/50 focus:outline-none focus-visible:ring-2 focus-visible:ring-green-300"
        style={{
          background: "linear-gradient(135deg, rgba(12, 74, 35, 0.88), rgba(3, 35, 18, 0.9))",
          border: "1px solid rgba(74, 222, 128, 0.38)",
          boxShadow: "0 12px 30px rgba(0, 0, 0, 0.18)",
        }}
      >
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(74, 222, 128, 0.16)", border: "1px solid rgba(74, 222, 128, 0.28)" }}>
              <Sparkles size={21} className="text-green-300" />
            </span>
            <span className="min-w-0">
              <span className="block text-white font-black text-base">
                {lang === "hi" ? "आज की खबरों का AI सारांश" : lang === "mr" ? "आजच्या बातम्यांचा AI सारांश" : "Summarize Today's News"}
              </span>
              <span className="block text-green-100/65 text-xs mt-1">
                {lang === "hi" ? "आज की किसान उपयोगी खबरें और AI से सवाल पूछें" : lang === "mr" ? "आजच्या शेतकरी उपयोगी बातम्या आणि AI ला प्रश्न विचारा" : "Today's farmer updates, summarized by AI. Ask follow-up questions."}
              </span>
            </span>
          </div>
          <span className="text-green-200 flex-shrink-0"><ArrowLeft size={19} className="rotate-180" /></span>
        </div>
      </button>
      <div className="flex items-start justify-between gap-3 mb-1">
        <div>
          <h2 className="text-white font-black text-xl mb-1">
            {t(lang, "farmingNews")}
          </h2>
          <p className="text-green-300/70 text-xs uppercase tracking-wider">
            {copy.latest}
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadNews(true)}
          disabled={loading}
          aria-busy={loading}
          className="sens-secondary-button sens-secondary-button--compact flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50"
          style={{
            background: "rgba(74, 222, 128, 0.1)",
            border: "1px solid rgba(74, 222, 128, 0.25)",
          }}
        >
          <RefreshCw size={14} className={loading ? "animate-spin" : ""} />
          {copy.refresh}
        </button>
      </div>

      {formattedUpdateTime && (
        <p className="text-white/35 text-[11px] mb-4">
          {copy.updated}: {formattedUpdateTime}
        </p>
      )}

      {(isStale || isPartial) && (
        <div
          className="rounded-lg px-3 py-2 mb-3 text-xs text-amber-100/90"
          style={{
            background: "rgba(245, 158, 11, 0.1)",
            border: "1px solid rgba(245, 158, 11, 0.22)",
          }}
        >
          {isStale ? copy.stale : copy.partial}
        </div>
      )}

      {!loading && items.length === 0 && (
        <a className="block mb-3 p-3 rounded-xl bg-green-950 text-green-100 underline"
          href="https://news.google.com/search?q=India%20agriculture%20farmers&hl=en-IN&gl=IN&ceid=IN:en"
          target="_blank" rel="noopener noreferrer">
          {lang === "mr" ? "Google News वर शेतीच्या बातम्या वाचा" :
            lang === "hi" ? "Google News पर खेती की खबरें पढ़ें" : "Open farming headlines on Google News"} ↗
        </a>
      )}

      {error && (
        <div
          className="rounded-xl p-4 mb-3 text-sm text-red-100"
          style={{
            background: "rgba(127, 29, 29, 0.2)",
            border: "1px solid rgba(248, 113, 113, 0.25)",
          }}
        >
          <p>{error}</p>
          <button
            type="button"
            onClick={() => void loadNews(true)}
            className="sens-secondary-button sens-secondary-button--text mt-2 font-bold underline underline-offset-2"
          >
            {copy.retry}
          </button>
        </div>
      )}

      {loading && items.length === 0 && (
        <div
          className="rounded-xl p-5 text-center text-sm text-white/55"
          style={{
            background: "rgba(0, 15, 0, 0.65)",
            border: "1px solid rgba(74, 222, 128, 0.15)",
          }}
        >
          <RefreshCw size={18} className="animate-spin mx-auto mb-2 text-green-300" />
          {copy.loading}
        </div>
      )}

      {!loading && !error && items.length === 0 && (
        <div
          className="rounded-xl p-5 text-center text-sm text-white/55"
          style={{
            background: "rgba(0, 15, 0, 0.65)",
            border: "1px solid rgba(74, 222, 128, 0.15)",
          }}
        >
          {copy.empty}
        </div>
      )}

      <div className="flex flex-col gap-3 mt-3">
        {items.map((item) => {
          const action = item.videoId ? copy.watchVideo :
            lang === "mr" ? "बातमी वाचा" : lang === "hi" ? "खबर पढ़ें" : "Read article";
          const publishedLabel = item.publishedAt
            ? new Date(item.publishedAt).toLocaleString(locale, {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "numeric",
                minute: "2-digit",
              })
            : copy.dateUnavailable;

          return (
            <a
              key={item.id}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.title + " — " + action}
              className="block rounded-xl overflow-hidden group focus:outline-none focus-visible:ring-2 focus-visible:ring-green-300"
              style={{
                background: "rgba(0, 15, 0, 0.72)",
                border: "1px solid rgba(74, 222, 128, 0.2)",
              }}
            >
              {item.videoId && <div className="relative">
                <img
                  src={item.thumbnailUrl}
                  alt={item.title}
                  loading="lazy"
                  className="w-full aspect-video object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                />
                <div
                  className="absolute inset-0 flex items-center justify-center"
                  style={{ background: "rgba(0, 0, 0, 0.12)" }}
                >
                  <span
                    className="flex items-center justify-center rounded-full"
                    style={{
                      width: 58,
                      height: 58,
                      background: "rgba(0, 0, 0, 0.78)",
                      border: "2px solid rgba(255, 255, 255, 0.9)",
                      boxShadow: "0 4px 18px rgba(0,0,0,0.35)",
                    }}
                  >
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="white" aria-hidden="true">
                      <polygon points="6,3 20,12 6,21" />
                    </svg>
                  </span>
                </div>
                <span className="absolute left-3 bottom-3 rounded px-2 py-1 text-[10px] font-black text-white bg-red-600">
                  YouTube
                </span>
              </div>}

              <div className="p-3">
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span
                    className="rounded-full px-2.5 py-1 text-[10px] font-bold text-green-200"
                    style={{
                      background: "rgba(74, 222, 128, 0.1)",
                      border: "1px solid rgba(74, 222, 128, 0.22)",
                    }}
                  >
                    {item.category}
                  </span>
                  <span className="text-white/40 text-[11px] text-right">
                    {publishedLabel}
                  </span>
                </div>

                <h3 className="text-white font-bold text-base leading-snug mb-2 group-hover:text-green-100">
                  {item.title}
                </h3>

                {item.summary && (
                  <p className="text-white/65 text-sm leading-relaxed mb-3 line-clamp-3">
                    {item.summary}
                  </p>
                )}

                <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
                  <span className="text-green-300 text-xs font-semibold">
                    {item.source}
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-green-200">
                    {action}
                    <ExternalLink size={13} />
                  </span>
                </div>
              </div>
            </a>
          );
        })}
      </div>
      </>
      )}
    </div>
  );
}


interface NewsBriefingSource {
  title: string;
  source: string;
  category: string;
  url: string;
  publishedAt: string | null;
}

interface NewsBriefingData {
  date: string;
  summary: string;
  generatedAt: string;
  itemCount: number;
  isPartial: boolean;
  sources: NewsBriefingSource[];
}

interface NewsAssistantMessage {
  role: "user" | "model";
  text: string;
}

const NEWS_ASSISTANT_COPY: Record<Language, {
  title: string;
  subtitle: string;
  back: string;
  refresh: string;
  generating: string;
  generated: string;
  sourceCount: string;
  partial: string;
  askTitle: string;
  placeholder: string;
  send: string;
  thinking: string;
  loadError: string;
  askError: string;
  sources: string;
}> = {
  en: {
    title: "Today's Farmer Briefing",
    subtitle: "A simple AI summary of today's verified farmer-relevant updates.",
    back: "Back to news",
    refresh: "Regenerate",
    generating: "Collecting today's news and preparing your briefing...",
    generated: "AI briefing prepared",
    sourceCount: "stories used",
    partial: "Some connected news sources were unavailable. This briefing uses the stories that could be reached.",
    askTitle: "Ask AI about today's news",
    placeholder: "Ask about a scheme, crop update or recommendation...",
    send: "Send",
    thinking: "Thinking...",
    loadError: "Today's briefing could not be loaded. Please try again.",
    askError: "The AI assistant could not answer. Please try again.",
    sources: "News used for this briefing",
  },
  hi: {
    title: "आज की किसान न्यूज़ ब्रीफिंग",
    subtitle: "आज की किसान उपयोगी खबरों का आसान AI सारांश।",
    back: "खबरों पर वापस जाएँ",
    refresh: "फिर से बनाएँ",
    generating: "आज की खबरें इकट्ठा करके सारांश बनाया जा रहा है...",
    generated: "AI सारांश तैयार",
    sourceCount: "खबरें शामिल",
    partial: "कुछ समाचार स्रोत उपलब्ध नहीं थे। यह सारांश उपलब्ध खबरों पर आधारित है।",
    askTitle: "आज की खबरों के बारे में AI से पूछें",
    placeholder: "योजना, फसल अपडेट या सलाह के बारे में पूछें...",
    send: "भेजें",
    thinking: "जवाब तैयार हो रहा है...",
    loadError: "आज का सारांश लोड नहीं हो पाया। फिर कोशिश करें।",
    askError: "AI अभी जवाब नहीं दे पाया। फिर कोशिश करें।",
    sources: "इस सारांश में इस्तेमाल खबरें",
  },
  mr: {
    title: "आजची शेतकरी न्यूज ब्रीफिंग",
    subtitle: "आजच्या शेतकऱ्यांसाठी उपयुक्त बातम्यांचा सोपा AI सारांश.",
    back: "बातम्यांकडे परत जा",
    refresh: "पुन्हा तयार करा",
    generating: "आजच्या बातम्या गोळा करून सारांश तयार होत आहे...",
    generated: "AI सारांश तयार",
    sourceCount: "बातम्या समाविष्ट",
    partial: "काही बातमी स्रोत उपलब्ध नव्हते. हा सारांश उपलब्ध बातम्यांवर आधारित आहे.",
    askTitle: "आजच्या बातम्यांबद्दल AI ला विचारा",
    placeholder: "योजना, पीक अपडेट किंवा सल्ल्याबद्दल विचारा...",
    send: "पाठवा",
    thinking: "उत्तर तयार होत आहे...",
    loadError: "आजचा सारांश लोड झाला नाही. पुन्हा प्रयत्न करा.",
    askError: "AI सध्या उत्तर देऊ शकले नाही. पुन्हा प्रयत्न करा.",
    sources: "या सारांशासाठी वापरलेल्या बातम्या",
  },
};

function TodayNewsBriefing({ lang, onBack }: { lang: Language; onBack: () => void }) {
  const copy = NEWS_ASSISTANT_COPY[lang];
  const locale = lang === "mr" ? "mr-IN" : lang === "hi" ? "hi-IN" : "en-IN";
  const [briefing, setBriefing] = useState<NewsBriefingData | null>(null);
  const [loading, setLoading] = useState(true);
  const [asking, setAsking] = useState(false);
  const [error, setError] = useState("");
  const [question, setQuestion] = useState("");
  const [messages, setMessages] = useState<NewsAssistantMessage[]>([]);

  const loadBriefing = useCallback(async (forceRefresh = false) => {
    setLoading(true);
    setError("");
    try {
      const url = `/api/news/briefing?language=${lang}${forceRefresh ? "&refresh=1" : ""}`;
      const response = await apiFetch(url, {
        method: "GET",
        headers: { Accept: "application/json" },
        cache: "no-store",
      });
      const payload = await response.json() as NewsBriefingData & { error?: string };
      if (!response.ok) throw new Error(payload.error || copy.loadError);
      setBriefing({
        date: payload.date,
        summary: payload.summary,
        generatedAt: payload.generatedAt,
        itemCount: payload.itemCount,
        isPartial: Boolean(payload.isPartial),
        sources: Array.isArray(payload.sources) ? payload.sources : [],
      });
    } catch {
      setError(copy.loadError);
    } finally {
      setLoading(false);
    }
  }, [lang, copy.loadError]);

  useEffect(() => {
    void loadBriefing();
  }, [loadBriefing]);

  const askQuestion = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const prompt = question.trim();
    if (!prompt || asking) return;
    setQuestion("");
    setError("");
    setAsking(true);
    setMessages((current) => [...current, { role: "user", text: prompt }]);

    try {
      const response = await apiFetch("/api/news/briefing/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          question: prompt,
          language: lang,
          history: messages.slice(-6),
        }),
      });
      const payload = await response.json() as { answer?: string; error?: string };
      if (!response.ok || !payload.answer) throw new Error(payload.error || copy.askError);
      setMessages((current) => [...current, { role: "model", text: payload.answer! }]);
    } catch {
      setError(copy.askError);
    } finally {
      setAsking(false);
    }
  };

  const dateLabel = briefing?.date
    ? new Date(`${briefing.date}T00:00:00+05:30`).toLocaleDateString(locale, {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      })
    : "";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between gap-2">
        <button type="button" onClick={onBack} className="inline-flex items-center gap-2 text-sm font-semibold text-green-200 hover:text-green-100">
          <ArrowLeft size={17} /> {copy.back}
        </button>
        <button
          type="button"
          onClick={() => void loadBriefing(true)}
          disabled={loading}
          aria-busy={loading}
          className="sens-secondary-button sens-secondary-button--compact inline-flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold disabled:opacity-50"
          style={{ background: "rgba(74, 222, 128, 0.1)", border: "1px solid rgba(74, 222, 128, 0.25)" }}
        >
          <RefreshCw size={13} className={loading ? "animate-spin" : ""} /> {copy.refresh}
        </button>
      </div>

      <section className="rounded-2xl p-4 sm:p-5" style={{ background: "linear-gradient(145deg, rgba(5, 42, 20, 0.96), rgba(0, 15, 8, 0.96))", border: "1px solid rgba(74, 222, 128, 0.28)" }}>
        <div className="flex items-start gap-3 mb-4">
          <div className="w-11 h-11 rounded-xl flex items-center justify-center flex-shrink-0" style={{ background: "rgba(74, 222, 128, 0.14)" }}>
            <Bot size={22} className="text-green-300" />
          </div>
          <div className="min-w-0">
            <p className="text-green-300 text-[10px] font-black uppercase tracking-[0.18em]">SENSOTECH AI</p>
            <h2 className="text-white font-black text-xl mt-1">{copy.title}</h2>
            <p className="text-white/55 text-xs mt-1">{dateLabel || copy.subtitle}</p>
          </div>
        </div>
        <p className="text-white/65 text-sm mb-4">{copy.subtitle}</p>

        {briefing?.isPartial && (
          <div className="rounded-lg p-3 mb-3 text-xs text-amber-100/90" style={{ background: "rgba(245, 158, 11, 0.1)", border: "1px solid rgba(245, 158, 11, 0.22)" }}>
            {copy.partial}
          </div>
        )}

        {loading ? (
          <div className="rounded-xl p-5 text-sm text-white/60 text-center" style={{ background: "rgba(0,0,0,0.22)" }}>
            <RefreshCw size={19} className="animate-spin mx-auto mb-2 text-green-300" />
            {copy.generating}
          </div>
        ) : error && !briefing ? (
          <div className="rounded-xl p-4 text-sm text-red-100" style={{ background: "rgba(127, 29, 29, 0.18)", border: "1px solid rgba(248, 113, 113, 0.24)" }}>
            {error}
            <button type="button" onClick={() => void loadBriefing(true)} className="sens-secondary-button sens-secondary-button--text block mt-2 font-bold underline underline-offset-2">{copy.refresh}</button>
          </div>
        ) : briefing ? (
          <>
            <div className="flex items-center justify-between gap-2 mb-3 text-[11px] text-white/45">
              <span>{briefing.itemCount} {copy.sourceCount}</span>
              <span>{copy.generated}</span>
            </div>
            <div className="rounded-xl p-4 text-sm leading-7 text-white/90 whitespace-pre-wrap" style={{ background: "rgba(0,0,0,0.25)", border: "1px solid rgba(255,255,255,0.07)" }}>
              {briefing.summary}
            </div>
            {briefing.sources.length > 0 && (
              <div className="mt-4">
                <h3 className="text-green-200 text-xs font-bold mb-2">{copy.sources}</h3>
                <div className="flex flex-col gap-2">
                  {briefing.sources.map((source, index) => (
                    <a key={source.url} href={source.url} target="_blank" rel="noopener noreferrer" className="rounded-lg p-3 flex items-center justify-between gap-3 text-xs text-white/75 hover:bg-white/5" style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.07)" }}>
                      <span className="min-w-0">
                        <span className="block text-green-200/70 mb-1">{source.category} · {source.source}</span>
                        <span className="block line-clamp-2">{index + 1}. {source.title}</span>
                      </span>
                      <ExternalLink size={14} className="flex-shrink-0 text-green-300" />
                    </a>
                  ))}
                </div>
              </div>
            )}
          </>
        ) : null}
      </section>

      <section className="rounded-2xl p-4" style={{ background: "rgba(0, 15, 0, 0.78)", border: "1px solid rgba(74, 222, 128, 0.2)" }}>
        <div className="flex items-center gap-2 mb-3">
          <Sparkles size={18} className="text-green-300" />
          <h3 className="text-white font-bold text-base">{copy.askTitle}</h3>
        </div>
        {messages.length > 0 && (
          <div className="flex flex-col gap-3 mb-4">
            {messages.map((message, index) => (
              <div key={index} className={`max-w-[92%] rounded-xl p-3 text-sm leading-6 whitespace-pre-wrap ${message.role === "user" ? "self-end bg-green-800/70 text-white" : "self-start bg-white/5 text-white/85 border border-white/10"}`}>
                {message.role === "model" && <Bot size={15} className="inline mr-2 text-green-300" />}
                {message.text}
              </div>
            ))}
          </div>
        )}
        {error && briefing && <p className="text-red-200 text-xs mb-3">{error}</p>}
        {asking && <p className="text-green-200/70 text-xs mb-3 inline-flex items-center gap-2"><RefreshCw size={13} className="animate-spin" /> {copy.thinking}</p>}
        <form onSubmit={askQuestion} className="flex items-end gap-2">
          <textarea
            value={question}
            onChange={(event) => setQuestion(event.target.value)}
            rows={2}
            maxLength={800}
            placeholder={copy.placeholder}
            className="flex-1 resize-none rounded-xl px-3 py-3 text-sm text-white placeholder:text-white/35 outline-none focus:ring-2 focus:ring-green-500/60"
            style={{ background: "rgba(255,255,255,0.06)", border: "1px solid rgba(74, 222, 128, 0.18)" }}
          />
          <button type="submit" disabled={asking || !question.trim()} aria-label={copy.send} className="sens-icon-button w-11 h-11 rounded-xl flex items-center justify-center text-black disabled:opacity-40" style={{ background: "linear-gradient(135deg, #4ade80, #86efac)" }}>
            <Send size={17} />
          </button>
        </form>
      </section>
    </div>
  );
}
