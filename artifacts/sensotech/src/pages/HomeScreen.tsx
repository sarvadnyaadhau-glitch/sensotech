import { useCallback, useEffect, useState } from "react";
import { ExternalLink, Leaf, RefreshCw } from "lucide-react";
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

export default function HomeScreen({ profile, onFarmClick, onNav, activeNav, lang, onLogout, isAdmin, currentFarmName, profileModalRequest, onProfileModalHandled, onMenuNavigate }: HomeScreenProps) {
  const [showProfile, setShowProfile] = useState(false);

  useEffect(() => {
    if (profileModalRequest) {
      setShowProfile(true);
      onProfileModalHandled();
    }
  }, [profileModalRequest, onProfileModalHandled]);

  return (
    <div
      className="relative min-h-screen flex flex-col"
      style={{
        backgroundImage: `url('https://images.unsplash.com/photo-1500382017468-9049fed747ef?w=1920&q=80')`,
        backgroundSize: "cover",
        backgroundPosition: "center",
        backgroundAttachment: "fixed",
      }}
    >
      <div className="absolute inset-0" style={{ background: "rgba(0, 10, 0, 0.65)" }} />

      <div className="relative z-10 flex flex-col min-h-screen">
        {/* Professional Header */}
        <div
          className="px-5 pt-5 pb-3"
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
                  className="rounded-full px-2 py-1 text-[10px] font-black uppercase tracking-wide text-yellow-200"
                  style={{ background: "rgba(250, 204, 21, 0.14)", border: "1px solid rgba(250, 204, 21, 0.35)" }}
                >
                  Admin
                </span>
              )}
              <button
                onClick={() => setShowProfile(true)}
                className="w-11 h-11 rounded-full flex items-center justify-center font-bold text-lg relative"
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
        <div className="flex-1 px-4 pt-5 pb-24 overflow-y-auto">
          {activeNav === "home" && (
            <>
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-white font-black text-2xl">{t(lang, "myFarms")}</h2>
                <span className="text-white/40 text-xs">
                  {new Date().toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}
                </span>
              </div>
              <div className="flex flex-col gap-4">
                {farms.map((farm) => (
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
        <div
          className="bottom-nav fixed bottom-0 left-0 right-0 flex items-center justify-around px-6 py-3"
          style={{ background: "rgba(0, 10, 0, 0.88)", border: "1px solid rgba(74, 222, 128, 0.15)", borderBottom: "none" }}
        >
          <button onClick={() => onNav("chat")} className="flex flex-col items-center gap-1 py-2 px-4">
            <span className="text-2xl" style={{ opacity: activeNav === "chat" ? 1 : 0.4, transform: activeNav === "chat" ? "scale(1.15)" : "scale(1)", transition: "all 0.2s" }}>💬</span>
            <span className="text-xs font-medium" style={{ color: activeNav === "chat" ? "#4ade80" : "rgba(255,255,255,0.4)" }}>{t(lang, "community")}</span>
          </button>
          <button onClick={() => onNav("home")} className="flex flex-col items-center gap-1 py-2 px-4">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center"
              style={{ background: activeNav === "home" ? "linear-gradient(135deg, #16a34a, #4ade80)" : "rgba(74, 222, 128, 0.1)", border: "2px solid rgba(74, 222, 128, 0.4)", transition: "all 0.2s" }}
            >
              <span className="text-xl">🏠</span>
            </div>
            <span className="text-xs font-medium" style={{ color: activeNav === "home" ? "#4ade80" : "rgba(255,255,255,0.4)" }}>{t(lang, "home")}</span>
          </button>
          <button onClick={() => onNav("news")} className="flex flex-col items-center gap-1 py-2 px-4">
            <span className="text-2xl" style={{ opacity: activeNav === "news" ? 1 : 0.4, transform: activeNav === "news" ? "scale(1.15)" : "scale(1)", transition: "all 0.2s" }}>📰</span>
            <span className="text-xs font-medium" style={{ color: activeNav === "news" ? "#4ade80" : "rgba(255,255,255,0.4)" }}>{t(lang, "news")}</span>
          </button>
        </div>
      </div>

      {/* Profile Popup */}
      {showProfile && (
        <div className="fixed inset-0 z-50 flex items-center justify-center px-4">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => setShowProfile(false)} />
          <div className="relative w-full max-w-sm rounded-2xl p-6" style={{ background: "rgba(5, 20, 5, 0.95)", border: "1px solid rgba(74, 222, 128, 0.3)" }}>
            <button onClick={() => setShowProfile(false)} className="absolute top-4 right-4 w-8 h-8 rounded-full flex items-center justify-center text-white/60 hover:text-white" style={{ background: "rgba(255,255,255,0.05)" }}>✕</button>
            <div className="flex flex-col items-center mb-6">
              <div className="w-20 h-20 rounded-full flex items-center justify-center text-3xl font-black text-white mb-3" style={{ background: "linear-gradient(135deg, #16a34a, #4ade80)" }}>
                {profile.name.charAt(0).toUpperCase()}
              </div>
              <h3 className="text-white font-bold text-xl">{profile.name}</h3>
              <p className="text-green-300 text-sm">{profile.mobile}</p>
            </div>
            <div className="flex flex-col gap-3 mb-5">
              {[
                { label: t(lang, "address"), value: profile.address || "Akola, Maharashtra" },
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
            <button className="w-full py-3 rounded-xl font-bold text-white/70 text-sm transition-all hover:text-white" style={{ background: "rgba(74, 222, 128, 0.08)", border: "1px solid rgba(74, 222, 128, 0.2)" }}>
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
  const posts = [
    { id: 1, author: "Ramesh Patil", role: "Agricultural Expert", time: "2h ago", content: "Best time to apply NPK fertilizer for lemon trees is early morning. Mix 200g NPK with 10L water per tree. 🌿", likes: 48, comments: 12, avatar: "R" },
    { id: 2, author: "Dr. Sunita Jadhav", role: "Soil Scientist", time: "5h ago", content: "Soil moisture levels dropping across Maharashtra. Farmers in Vidarbha should activate drip irrigation immediately. pH should be 6.0–7.0.", likes: 92, comments: 27, avatar: "S" },
    { id: 3, author: "Santosh More", role: "Pomegranate Farmer", time: "1 day ago", content: "Using SENSOTECH AI pump control saved 35% water this season! The automated scheduling feature is amazing.", likes: 156, comments: 43, avatar: "S" },
  ];
  return (
    <div>
      <h2 className="text-white font-black text-xl mb-4">{t(lang, "communityFeed")}</h2>
      <div className="flex flex-col gap-4">
        {posts.map((post) => (
          <div key={post.id} className="rounded-2xl p-4" style={{ background: "rgba(0, 15, 0, 0.65)", border: "1px solid rgba(74, 222, 128, 0.15)" }}>
            <div className="flex items-center gap-3 mb-3">
              <div className="w-10 h-10 rounded-full flex items-center justify-center font-bold text-white text-sm" style={{ background: "linear-gradient(135deg, #166534, #4ade80)" }}>{post.avatar}</div>
              <div>
                <p className="text-white font-bold text-sm">{post.author}</p>
                <p className="text-green-400 text-xs">{post.role} • {post.time}</p>
              </div>
            </div>
            <p className="text-white/80 text-sm leading-relaxed mb-3">{post.content}</p>
            <div className="flex items-center gap-4">
              <button className="flex items-center gap-1.5 text-white/50 text-xs hover:text-green-400 transition-colors"><span>👍</span><span>{post.likes}</span></button>
              <button className="flex items-center gap-1.5 text-white/50 text-xs hover:text-green-400 transition-colors"><span>💬</span><span>{post.comments}</span></button>
            </div>
          </div>
        ))}
      </div>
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
          className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold text-green-200 disabled:opacity-50"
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
            className="mt-2 font-bold text-red-200 underline underline-offset-2"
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
              key={item.videoId}
              href={item.url}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={item.title + " — " + copy.watchVideo}
              className="block rounded-xl overflow-hidden group focus:outline-none focus-visible:ring-2 focus-visible:ring-green-300"
              style={{
                background: "rgba(0, 15, 0, 0.72)",
                border: "1px solid rgba(74, 222, 128, 0.2)",
              }}
            >
              <div className="relative">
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
              </div>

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
                    {copy.watchVideo}
                    <ExternalLink size={13} />
                  </span>
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </div>
  );
}
