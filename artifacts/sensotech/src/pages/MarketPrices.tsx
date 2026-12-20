import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Clock3,
  ExternalLink,
  Filter,
  MapPin,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";
import { apiFetch } from "@/lib/api-url";
import { type Language } from "@/lib/translations";

type MarketPriceRecord = {
  reportDate: string;
  commodity: string;
  market: string;
  variety: string | null;
  unit: string;
  arrivals: number | null;
  minimumPrice: number | null;
  maximumPrice: number | null;
  averagePrice: number | null;
};

type MarketPriceSnapshot = {
  source: "MSAMB";
  sourceLabel: string;
  sourceUrl: string;
  statistic: "averagePrice";
  reportDateFrom: string | null;
  reportDateTo: string | null;
  latestRecordDate: string | null;
  retrievedAt: string;
  recordCount: number;
  cacheStatus: "live" | "cached" | "stale";
  warning: string | null;
  records: MarketPriceRecord[];
};

interface MarketPricesProps {
  lang: Language;
  currentFarmName: string;
  onBack: () => void;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

const COPY: Record<Language, {
  title: string;
  subtitle: string;
  report: string;
  source: string;
  search: string;
  searchPlaceholder: string;
  market: string;
  allMarkets: string;
  sort: string;
  sourceOrder: string;
  highToLow: string;
  lowToHigh: string;
  records: string;
  markets: string;
  average: string;
  minimum: string;
  maximum: string;
  arrivals: string;
  refresh: string;
  loading: string;
  noResults: string;
  noData: string;
  errorTitle: string;
  retry: string;
  latestRecord: string;
  fetchedAt: string;
  cached: string;
  stale: string;
  gradeNotListed: string;
  unitNotReported: string;
  sourceNote: string;
  averageNote: string;
  saleNote: string;
  msambLink: string;
  agmarknetLink: string;
  reportFrom: string;
  to: string;
  allCommodities: string;
}> = {
  en: {
    title: "Market Prices",
    subtitle: "Maharashtra APMC arrivals and daily wholesale prices",
    report: "Official MSAMB daily report",
    source: "SOURCE",
    search: "Search commodity",
    searchPlaceholder: "Try cotton, wheat, soybean…",
    market: "APMC / Market",
    allMarkets: "All markets",
    sort: "Sort by average",
    sourceOrder: "Report order",
    highToLow: "Highest first",
    lowToHigh: "Lowest first",
    records: "Price records",
    markets: "Markets",
    average: "Average price",
    minimum: "Minimum",
    maximum: "Maximum",
    arrivals: "Arrivals",
    refresh: "Refresh report",
    loading: "Fetching the latest MSAMB report…",
    noResults: "No matching market records. A missing row does not mean zero price or zero arrivals.",
    noData: "The official report loaded, but it contains no parseable market rows.",
    errorTitle: "Market prices could not be loaded",
    retry: "Try again",
    latestRecord: "Latest row date",
    fetchedAt: "Retrieved",
    cached: "Recently cached report",
    stale: "Showing last successful report · may be outdated",
    gradeNotListed: "Variety / grade not specified",
    unitNotReported: "Unit not reported",
    sourceNote: "MSAMB publishes daily arrivals and prices uploaded by APMCs. The report can be delayed or incomplete; check the report date and the relevant APMC before selling.",
    averageNote: "This is MSAMB's reported average price (सर्वसाधारण दर), not AGMARKNET's modal price.",
    saleNote: "These are wholesale APMC observations, not a guaranteed farm-gate offer, MSP, net realization or price forecast. Transport, commission, quality and handling costs are not deducted.",
    msambLink: "Open MSAMB report",
    agmarknetLink: "Open AGMARKNET",
    reportFrom: "Report period",
    to: "to",
    allCommodities: "All commodities",
  },
  hi: {
    title: "मंडी भाव",
    subtitle: "महाराष्ट्र APMC की दैनिक आवक और थोक बाजार भाव",
    report: "आधिकारिक MSAMB दैनिक रिपोर्ट",
    source: "स्रोत",
    search: "फसल खोजें",
    searchPlaceholder: "कपास, गेहूँ, सोयाबीन…",
    market: "APMC / मंडी",
    allMarkets: "सभी मंडियां",
    sort: "औसत भाव के अनुसार",
    sourceOrder: "रिपोर्ट क्रम",
    highToLow: "सबसे ज्यादा पहले",
    lowToHigh: "सबसे कम पहले",
    records: "भाव रिकॉर्ड",
    markets: "मंडियां",
    average: "औसत भाव",
    minimum: "न्यूनतम",
    maximum: "अधिकतम",
    arrivals: "आवक",
    refresh: "रिपोर्ट रीफ्रेश",
    loading: "नवीनतम MSAMB रिपोर्ट लाई जा रही है…",
    noResults: "इस खोज से कोई रिकॉर्ड नहीं मिला। रिकॉर्ड न होना शून्य भाव या शून्य आवक नहीं है।",
    noData: "रिपोर्ट खुली, लेकिन पढ़ने योग्य मंडी रिकॉर्ड नहीं मिले।",
    errorTitle: "मंडी भाव लोड नहीं हो सके",
    retry: "फिर कोशिश करें",
    latestRecord: "नवीनतम रिकॉर्ड तारीख",
    fetchedAt: "प्राप्त किया",
    cached: "हाल में कैश की गई रिपोर्ट",
    stale: "आखिरी सफल रिपोर्ट दिख रही है · पुरानी हो सकती है",
    gradeNotListed: "किस्म / ग्रेड नहीं दिया",
    unitNotReported: "इकाई उपलब्ध नहीं",
    sourceNote: "MSAMB, APMC द्वारा अपलोड की गई दैनिक आवक और भाव प्रकाशित करता है। रिपोर्ट देर से या अधूरी हो सकती है; बेचने से पहले तारीख और संबंधित APMC से पुष्टि करें।",
    averageNote: "यह MSAMB का औसत भाव (सर्वसाधारण दर) है, AGMARKNET का modal price नहीं।",
    saleNote: "ये थोक APMC के भाव हैं, पक्की खेत-स्तरीय बिक्री कीमत, MSP, शुद्ध आय या भाव का पूर्वानुमान नहीं। परिवहन, कमीशन, गुणवत्ता और हैंडलिंग खर्च शामिल नहीं हैं।",
    msambLink: "MSAMB रिपोर्ट खोलें",
    agmarknetLink: "AGMARKNET खोलें",
    reportFrom: "रिपोर्ट अवधि",
    to: "से",
    allCommodities: "सभी फसलें",
  },
  mr: {
    title: "बाजारभाव",
    subtitle: "महाराष्ट्र APMC ची दैनिक आवक आणि घाऊक बाजारभाव",
    report: "अधिकृत MSAMB दैनिक अहवाल",
    source: "स्रोत",
    search: "शेतमाल शोधा",
    searchPlaceholder: "कापूस, गहू, सोयाबीन…",
    market: "APMC / बाजार समिती",
    allMarkets: "सर्व बाजार समित्या",
    sort: "सरासरी दरानुसार",
    sourceOrder: "अहवालातील क्रम",
    highToLow: "सर्वाधिक आधी",
    lowToHigh: "सर्वात कमी आधी",
    records: "दर नोंदी",
    markets: "बाजार समित्या",
    average: "सर्वसाधारण दर",
    minimum: "किमान",
    maximum: "कमाल",
    arrivals: "आवक",
    refresh: "अहवाल रिफ्रेश करा",
    loading: "नवीनतम MSAMB अहवाल घेत आहोत…",
    noResults: "या शोधासाठी नोंदी मिळाल्या नाहीत. नोंद नसणे म्हणजे शून्य दर किंवा शून्य आवक नाही.",
    noData: "अधिकृत अहवाल उघडला, पण वाचता येणाऱ्या बाजार नोंदी मिळाल्या नाहीत.",
    errorTitle: "बाजारभाव लोड करता आले नाहीत",
    retry: "पुन्हा प्रयत्न करा",
    latestRecord: "नवीनतम नोंदीची तारीख",
    fetchedAt: "मिळवले",
    cached: "अलीकडे कॅश केलेला अहवाल",
    stale: "शेवटचा यशस्वी अहवाल दाखवत आहोत · जुना असू शकतो",
    gradeNotListed: "जात / प्रत नमूद नाही",
    unitNotReported: "परिमाण उपलब्ध नाही",
    sourceNote: "MSAMB बाजार समित्यांनी अपलोड केलेली दैनिक आवक व बाजारभाव प्रकाशित करते. अहवाल उशिरा किंवा अपूर्ण असू शकतो; विक्रीपूर्वी तारीख आणि संबंधित बाजार समितीकडून खात्री करा.",
    averageNote: "हा MSAMB चा सर्वसाधारण दर आहे; AGMARKNET चा modal price नाही.",
    saleNote: "हे घाऊक APMC दर आहेत; हमीची शेतमाल विक्री किंमत, MSP, निव्वळ उत्पन्न किंवा भावाचा अंदाज नाही. वाहतूक, कमिशन, गुणवत्ता व हाताळणी खर्च वजा केलेले नाहीत.",
    msambLink: "MSAMB अहवाल उघडा",
    agmarknetLink: "AGMARKNET उघडा",
    reportFrom: "अहवाल कालावधी",
    to: "ते",
    allCommodities: "सर्व पिके",
  },
};

function formatDate(value: string | null, locale: string): string {
  if (!value) return "—";
  const date = new Date(`${value}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function formatPrice(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return `₹${new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value)}`;
}

function formatInteger(value: number | null): string {
  if (value === null || !Number.isFinite(value)) return "—";
  return new Intl.NumberFormat("en-IN", { maximumFractionDigits: 2 }).format(value);
}

export default function MarketPrices({ lang, currentFarmName, onBack, onMenuNavigate }: MarketPricesProps) {
  const copy = COPY[lang];
  const locale = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
  const [snapshot, setSnapshot] = useState<MarketPriceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [marketFilter, setMarketFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"source" | "high" | "low">("source");

  const loadReport = useCallback(async (forceRefresh = false) => {
    if (forceRefresh) setRefreshing(true);
    else setLoading(true);
    setError("");
    try {
      const response = await apiFetch("/api/farm-ai/market-prices/msamb", {
        method: "GET",
        cache: "no-store",
      });
      const payload = await response.json().catch(() => ({})) as MarketPriceSnapshot & { error?: string };
      if (!response.ok) throw new Error(payload.error || "Market-price service is unavailable.");
      if (!Array.isArray(payload.records)) throw new Error("The MSAMB report returned an unexpected response.");
      setSnapshot(payload);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Market-price service is unavailable.");
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadReport();
  }, [loadReport]);

  const marketOptions = useMemo(
    () => [...new Set(snapshot?.records.map((record) => record.market) ?? [])]
      .sort((a, b) => a.localeCompare(b, locale)),
    [snapshot, locale],
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);
    const filtered = (snapshot?.records ?? []).filter((record) => {
      const matchesMarket = marketFilter === "all" || record.market === marketFilter;
      const searchable = [record.commodity, record.market, record.variety ?? "", record.unit]
        .join(" ")
        .toLocaleLowerCase(locale);
      return matchesMarket && (!query || searchable.includes(query));
    });
    if (sortOrder === "high") {
      filtered.sort((a, b) => (b.averagePrice ?? -1) - (a.averagePrice ?? -1));
    } else if (sortOrder === "low") {
      filtered.sort((a, b) => {
        const left = a.averagePrice ?? Number.POSITIVE_INFINITY;
        const right = b.averagePrice ?? Number.POSITIVE_INFINITY;
        return left - right;
      });
    }
    return filtered;
  }, [snapshot, search, marketFilter, sortOrder, locale]);

  const marketCount = new Set(filteredRecords.map((record) => record.market)).size;
  const retrievedAt = snapshot?.retrievedAt
    ? new Intl.DateTimeFormat(locale, {
        day: "2-digit",
        month: "short",
        hour: "2-digit",
        minute: "2-digit",
        timeZone: "Asia/Kolkata",
      }).format(new Date(snapshot.retrievedAt))
    : "—";

  return (
    <main className="min-h-screen pb-12" style={{ background: "var(--surface-page)", color: "var(--text-1)" }}>
      <div className="mx-auto flex min-h-screen w-full max-w-6xl flex-col px-4 pb-10 sm:px-6">
        <header className="sticky top-0 z-20 -mx-4 flex items-center justify-between border-b px-4 py-3 backdrop-blur-xl sm:-mx-6 sm:px-6"
          style={{ background: "color-mix(in srgb, var(--surface-page) 92%, transparent)", borderColor: "var(--hairline)" }}>
          <div className="flex min-w-0 items-center gap-2.5">
            <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
            <button type="button" onClick={onBack} aria-label="Back to home" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border transition-colors hover:bg-white/5" style={{ borderColor: "var(--hairline)", color: "var(--text-2)" }}>
              <ArrowLeft size={19} />
            </button>
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{copy.title}</p>
              <p className="truncate text-[10px]" style={{ color: "var(--text-3)" }}>SENSOTECH · Economics & Market</p>
            </div>
          </div>
          <button type="button" onClick={() => void loadReport(true)} disabled={loading || refreshing}
            className="flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3 text-xs font-semibold transition-colors hover:bg-white/5 disabled:opacity-50"
            style={{ borderColor: "var(--hairline)", color: "var(--text-2)" }}>
            <RefreshCw size={15} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">{copy.refresh}</span>
          </button>
        </header>

        <section className="pb-5 pt-6 sm:pt-8">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wide"
              style={{ borderColor: "rgba(74,222,128,0.28)", background: "rgba(74,222,128,0.08)", color: "#86efac" }}>
              <span className="h-1.5 w-1.5 rounded-full bg-green-400" />
              {copy.report}
            </span>
            <span className="text-[10px]" style={{ color: "var(--text-3)" }}>{copy.source}: MSAMB</span>
          </div>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-3">
            <div>
              <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{copy.title}</h1>
              <p className="mt-1 max-w-2xl text-sm" style={{ color: "var(--text-2)" }}>{copy.subtitle}</p>
            </div>
            {snapshot && (
              <div className="rounded-xl border px-3 py-2 text-right" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
                <p className="text-[9px] uppercase tracking-wider" style={{ color: "var(--text-3)" }}>{copy.latestRecord}</p>
                <p className="mt-0.5 text-sm font-semibold tabular-nums">{formatDate(snapshot.latestRecordDate, locale)}</p>
              </div>
            )}
          </div>
        </section>

        {snapshot?.warning && (
          <div role="status" className="mb-4 rounded-xl border px-3 py-2.5 text-xs"
            style={{ borderColor: "rgba(245,158,11,0.35)", background: "rgba(245,158,11,0.08)", color: "#fcd34d" }}>
            {snapshot.warning}
          </div>
        )}
        {snapshot?.cacheStatus === "stale" && !snapshot.warning && (
          <div role="status" className="mb-4 rounded-xl border px-3 py-2.5 text-xs"
            style={{ borderColor: "rgba(245,158,11,0.35)", background: "rgba(245,158,11,0.08)", color: "#fcd34d" }}>
            {copy.stale}
          </div>
        )}
        {error && (
          <div role="alert" className="mb-4 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
            style={{ borderColor: "rgba(248,113,113,0.28)", background: "rgba(127,29,29,0.12)" }}>
            <div>
              <p className="text-sm font-semibold text-red-200">{copy.errorTitle}</p>
              <p className="mt-1 text-xs text-red-100/75">{error}</p>
            </div>
            <button type="button" onClick={() => void loadReport(true)} className="rounded-lg border border-red-200/20 px-3 py-2 text-xs font-semibold text-red-100 hover:bg-red-200/10">{copy.retry}</button>
          </div>
        )}

        <section className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
            <div className="flex items-center justify-between">
              <p className="text-xs" style={{ color: "var(--text-3)" }}>{copy.records}</p>
              <BarChart3 size={17} style={{ color: "#86efac" }} />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">{loading ? "—" : filteredRecords.length.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
            <div className="flex items-center justify-between">
              <p className="text-xs" style={{ color: "var(--text-3)" }}>{copy.markets}</p>
              <MapPin size={17} style={{ color: "#86efac" }} />
            </div>
            <p className="mt-2 text-2xl font-bold tabular-nums">{loading ? "—" : marketCount.toLocaleString("en-IN")}</p>
          </div>
          <div className="rounded-2xl border p-4" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
            <div className="flex items-center justify-between">
              <p className="text-xs" style={{ color: "var(--text-3)" }}>{copy.fetchedAt}</p>
              <Clock3 size={17} style={{ color: "#86efac" }} />
            </div>
            <p className="mt-2 text-base font-semibold tabular-nums">{loading ? "—" : retrievedAt}</p>
            <p className="mt-1 text-[10px]" style={{ color: "var(--text-3)" }}>
              {snapshot?.cacheStatus === "stale" ? copy.stale : snapshot?.cacheStatus === "cached" ? copy.cached : "MSAMB"}
            </p>
          </div>
        </section>

        <section className="mt-5 rounded-2xl border p-4 sm:p-5" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
          <div className="mb-3 flex items-center gap-2">
            <Filter size={16} style={{ color: "#86efac" }} />
            <h2 className="text-sm font-semibold">{copy.search}</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(180px,0.7fr)_minmax(180px,0.7fr)]">
            <label className="relative block">
              <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2" style={{ color: "var(--text-3)" }} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.searchPlaceholder}
                className="h-11 w-full rounded-xl border bg-transparent pl-9 pr-3 text-sm outline-none transition-colors focus:border-emerald-400/60"
                style={{ borderColor: "var(--hairline)", color: "var(--text-1)" }} />
            </label>
            <select value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)}
              aria-label={copy.market}
              className="h-11 rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-emerald-400/60"
              style={{ borderColor: "var(--hairline)", color: "var(--text-1)" }}>
              <option value="all">{copy.allMarkets}</option>
              {marketOptions.map((market) => <option key={market} value={market}>{market}</option>)}
            </select>
            <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as "source" | "high" | "low")}
              aria-label={copy.sort}
              className="h-11 rounded-xl border bg-transparent px-3 text-sm outline-none focus:border-emerald-400/60"
              style={{ borderColor: "var(--hairline)", color: "var(--text-1)" }}>
              <option value="source">{copy.sourceOrder}</option>
              <option value="high">{copy.highToLow}</option>
              <option value="low">{copy.lowToHigh}</option>
            </select>
          </div>
        </section>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-base font-semibold">{copy.report}</h2>
          {snapshot && (
            <p className="text-[10px] tabular-nums" style={{ color: "var(--text-3)" }}>
              {copy.reportFrom}: {formatDate(snapshot.reportDateFrom, locale)} {copy.to} {formatDate(snapshot.reportDateTo, locale)}
            </p>
          )}
        </div>

        {loading && (
          <div className="mt-3 rounded-2xl border p-8 text-center" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
            <RefreshCw size={20} className="mx-auto animate-spin" style={{ color: "#86efac" }} />
            <p className="mt-3 text-sm" style={{ color: "var(--text-2)" }}>{copy.loading}</p>
          </div>
        )}

        {!loading && !error && filteredRecords.length === 0 && (
          <div className="mt-3 rounded-2xl border p-8 text-center" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
            <Search size={22} className="mx-auto" style={{ color: "var(--text-3)" }} />
            <p className="mt-3 text-sm" style={{ color: "var(--text-2)" }}>{snapshot?.recordCount ? copy.noResults : copy.noData}</p>
          </div>
        )}

        {!loading && filteredRecords.length > 0 && (
          <div className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
            {filteredRecords.map((record, index) => (
              <article key={`${record.reportDate}-${record.commodity}-${record.market}-${record.variety ?? "na"}-${index}`}
                className="rounded-2xl border p-4 transition-colors hover:border-emerald-400/30 sm:p-5"
                style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <h3 className="truncate text-base font-semibold">{record.commodity}</h3>
                    <p className="mt-1 flex items-center gap-1.5 text-xs" style={{ color: "var(--text-2)" }}>
                      <MapPin size={12} />
                      <span className="truncate">{record.market}</span>
                      <span className="text-white/25">·</span>
                      <span className="truncate">{record.variety ?? copy.gradeNotListed}</span>
                    </p>
                  </div>
                  <span className="shrink-0 rounded-lg border px-2 py-1 text-[10px] tabular-nums"
                    style={{ borderColor: "var(--hairline)", color: "var(--text-3)" }}>
                    {formatDate(record.reportDate, locale)}
                  </span>
                </div>

                <div className="mt-4 flex flex-wrap items-end justify-between gap-2 rounded-xl px-3 py-3"
                  style={{ background: "rgba(74,222,128,0.07)", border: "1px solid rgba(74,222,128,0.14)" }}>
                  <div>
                    <p className="text-[10px] font-semibold uppercase tracking-wider" style={{ color: "#86efac" }}>{copy.average}</p>
                    <p className="mt-1 text-2xl font-bold tracking-tight tabular-nums">{formatPrice(record.averagePrice)}</p>
                  </div>
                  <p className="text-xs" style={{ color: "var(--text-2)" }}>/ {record.unit || copy.unitNotReported}</p>
                </div>

                <div className="mt-3 grid grid-cols-3 gap-2">
                  <div>
                    <p className="text-[10px]" style={{ color: "var(--text-3)" }}>{copy.minimum}</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">{formatPrice(record.minimumPrice)}</p>
                  </div>
                  <div>
                    <p className="text-[10px]" style={{ color: "var(--text-3)" }}>{copy.maximum}</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">{formatPrice(record.maximumPrice)}</p>
                  </div>
                  <div>
                    <p className="text-[10px]" style={{ color: "var(--text-3)" }}>{copy.arrivals}</p>
                    <p className="mt-1 text-sm font-semibold tabular-nums">{formatInteger(record.arrivals)}</p>
                    <p className="text-[9px]" style={{ color: "var(--text-3)" }}> {record.unit}</p>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="mt-6 rounded-2xl border p-4 sm:p-5" style={{ borderColor: "var(--hairline)", background: "var(--surface-card)" }}>
          <div className="flex items-center gap-2">
            <TrendingUp size={17} style={{ color: "#86efac" }} />
            <h2 className="text-sm font-semibold">Price source & notes</h2>
          </div>
          <p className="mt-2 text-xs leading-5" style={{ color: "var(--text-2)" }}>{copy.sourceNote}</p>
          <p className="mt-2 text-xs leading-5" style={{ color: "var(--text-2)" }}>{copy.averageNote}</p>
          <p className="mt-2 text-xs leading-5" style={{ color: "var(--text-2)" }}>{copy.saleNote}</p>
          <div className="mt-4 flex flex-wrap gap-3 text-xs font-semibold">
            <a href="https://www.msamb.com/Sakal.aspx" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-emerald-300 underline underline-offset-4">
              {copy.msambLink} <ExternalLink size={12} />
            </a>
            <a href="https://agmarknet.gov.in/" target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-emerald-300 underline underline-offset-4">
              {copy.agmarknetLink} <ExternalLink size={12} />
            </a>
          </div>
        </section>
      </div>
    </main>
  );
}
