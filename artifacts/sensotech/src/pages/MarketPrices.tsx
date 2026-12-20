import { useCallback, useEffect, useMemo, useState } from "react";
import {
  ArrowLeft,
  BarChart3,
  Clock3,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  TrendingUp,
} from "lucide-react";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";
import { apiFetch } from "@/lib/api-url";
import { type Language } from "@/lib/translations";
import { useSensorData } from "@/lib/useSensorData";

// One optimized Unsplash commodity photo is reused across the page and metric cards.
const MARKET_COMMODITY_IMAGE = "https://images.unsplash.com/photo-1709236550338-e2bcc3beee70?auto=format&fit=crop&w=1600&q=58";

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
  farmId: string;
  allowLegacyMauliFeed: boolean;
  farmerLocation: string;
  farmerCrop: string;
  onFarmerContextChange: (updates: { marketLocation?: string; crop?: string }) => Promise<void>;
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
  farmerContext: string;
  locationLabel: string;
  cropLabel: string;
  change: string;
  save: string;
  cancel: string;
  locationPlaceholder: string;
  cropPlaceholder: string;
  notSet: string;
  locationMatchedHint: string;
  locationFallbackHint: string;
  saveFailed: string;
  sourceNotesTitle: string;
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
    farmerContext: "Your farm details",
    locationLabel: "Farm location",
    cropLabel: "Selected crop",
    change: "Change",
    save: "Save",
    cancel: "Cancel",
    locationPlaceholder: "Village / taluka / district",
    cropPlaceholder: "e.g. Cotton, Soybean, Wheat",
    notSet: "Not set",
    locationMatchedHint: "APMC names matching this location are prioritised. This is a name match, not a distance estimate.",
    locationFallbackHint: "No APMC name matched this location. All Maharashtra markets remain available; choose a market below.",
    saveFailed: "Could not save these details. Please try again.",
    sourceNotesTitle: "Price source & notes",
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
    farmerContext: "आपके खेत की जानकारी",
    locationLabel: "खेत का स्थान",
    cropLabel: "चुनी हुई फसल",
    change: "बदलें",
    save: "सेव करें",
    cancel: "रद्द करें",
    locationPlaceholder: "गाँव / तहसील / जिला",
    cropPlaceholder: "जैसे कपास, सोयाबीन, गेहूँ",
    notSet: "सेट नहीं है",
    locationMatchedHint: "इस स्थान के नाम से मेल खाने वाली APMC मंडियों को प्राथमिकता दी गई है। यह नाम का मिलान है, दूरी का अनुमान नहीं।",
    locationFallbackHint: "इस स्थान से मेल खाने वाला APMC नाम नहीं मिला। महाराष्ट्र की सभी मंडियाँ उपलब्ध हैं; नीचे मंडी चुनें।",
    saveFailed: "जानकारी सेव नहीं हो सकी। फिर कोशिश करें।",
    sourceNotesTitle: "भाव का स्रोत और जानकारी",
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
    farmerContext: "तुमच्या शेताची माहिती",
    locationLabel: "शेताचे ठिकाण",
    cropLabel: "निवडलेले पीक",
    change: "बदला",
    save: "जतन करा",
    cancel: "रद्द करा",
    locationPlaceholder: "गाव / तालुका / जिल्हा",
    cropPlaceholder: "उदा. कापूस, सोयाबीन, गहू",
    notSet: "निवडलेले नाही",
    locationMatchedHint: "या ठिकाणाच्या नावाशी जुळणाऱ्या APMC बाजारांना प्राधान्य दिले आहे. हा नावाचा मेळ आहे, अंतराचा अंदाज नाही.",
    locationFallbackHint: "या ठिकाणाशी जुळणारे APMC नाव मिळाले नाही. महाराष्ट्रातील सर्व बाजार उपलब्ध आहेत; खाली बाजार निवडा.",
    saveFailed: "माहिती जतन करता आली नाही. पुन्हा प्रयत्न करा.",
    sourceNotesTitle: "दराचा स्रोत आणि माहिती",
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

export default function MarketPrices({
  lang,
  currentFarmName,
  farmId,
  allowLegacyMauliFeed,
  farmerLocation,
  farmerCrop,
  onFarmerContextChange,
  onBack,
  onMenuNavigate,
}: MarketPricesProps) {
  const copy = COPY[lang];
  const locale = lang === "hi" ? "hi-IN" : lang === "mr" ? "mr-IN" : "en-IN";
  const sensor = useSensorData(farmId, allowLegacyMauliFeed);
  const [marketLocation, setMarketLocation] = useState(farmerLocation.trim());
  const [crop, setCrop] = useState(farmerCrop.trim());
  const [locationDraft, setLocationDraft] = useState(farmerLocation.trim());
  const [cropDraft, setCropDraft] = useState(farmerCrop.trim());
  const [editingLocation, setEditingLocation] = useState(false);
  const [editingCrop, setEditingCrop] = useState(false);
  const [savingContext, setSavingContext] = useState(false);
  const [contextSaveError, setContextSaveError] = useState("");
  const [sensorCropFallback, setSensorCropFallback] = useState(!farmerCrop.trim());
  const [snapshot, setSnapshot] = useState<MarketPriceSnapshot | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [marketFilter, setMarketFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState<"source" | "high" | "low">("source");

  useEffect(() => {
    if (sensorCropFallback && !crop.trim() && !sensor.isDemoFallback && sensor.data.crop?.trim()) {
      const sensorCrop = sensor.data.crop.trim();
      setCrop(sensorCrop);
      setCropDraft(sensorCrop);
    }
  }, [sensorCropFallback, crop, sensor.isDemoFallback, sensor.data.crop]);

  const saveLocation = async () => {
    const nextLocation = locationDraft.trim();
    if (!nextLocation || savingContext) return;
    setSavingContext(true);
    setContextSaveError("");
    try {
      await onFarmerContextChange({ marketLocation: nextLocation });
      setMarketLocation(nextLocation);
      setMarketFilter("all");
      setEditingLocation(false);
    } catch {
      setContextSaveError(copy.saveFailed);
    } finally {
      setSavingContext(false);
    }
  };

  const saveCrop = async () => {
    const nextCrop = cropDraft.trim();
    if (savingContext) return;
    setSavingContext(true);
    setContextSaveError("");
    try {
      await onFarmerContextChange({ crop: nextCrop });
      setCrop(nextCrop);
      setSensorCropFallback(false);
      setEditingCrop(false);
    } catch {
      setContextSaveError(copy.saveFailed);
    } finally {
      setSavingContext(false);
    }
  };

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

  const locationTerms = marketLocation
    .toLocaleLowerCase(locale)
    .split(/[,/]/)
    .map((part) => part.replace(/\b(?:maharashtra|india|district|taluka|tehsil|village|post|at)\b/gi, " ").trim())
    .filter((part) => part.length >= 3);

  const locationMatchedRecords = useMemo(
    () => (snapshot?.records ?? []).filter((record) => {
      const marketName = record.market.toLocaleLowerCase(locale);
      return locationTerms.some((term) => marketName.includes(term));
    }),
    [snapshot, locale, marketLocation],
  );
  const hasLocationMatch = locationTerms.length > 0 && locationMatchedRecords.length > 0;
  const locationScopedRecords = hasLocationMatch ? locationMatchedRecords : (snapshot?.records ?? []);

  const marketOptions = useMemo(
    () => [...new Set(locationScopedRecords.map((record) => record.market))]
      .sort((a, b) => a.localeCompare(b, locale)),
    [locationScopedRecords, locale],
  );

  const filteredRecords = useMemo(() => {
    const query = search.trim().toLocaleLowerCase(locale);
    const cropQuery = crop.trim().toLocaleLowerCase(locale);
    const filtered = locationScopedRecords.filter((record) => {
      const matchesMarket = marketFilter === "all" || record.market === marketFilter;
      const matchesCrop = !cropQuery || record.commodity.toLocaleLowerCase(locale).includes(cropQuery);
      const searchable = [record.commodity, record.market, record.variety ?? "", record.unit]
        .join(" ")
        .toLocaleLowerCase(locale);
      return matchesMarket && matchesCrop && (!query || searchable.includes(query));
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
  }, [locationScopedRecords, search, marketFilter, sortOrder, locale, crop]);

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
    <>
      <link rel="preload" as="image" href={MARKET_COMMODITY_IMAGE} />
      <main className="market-prices-page min-h-screen pb-16">
      <style>{`
        .market-prices-page {
          position: relative; isolation: isolate; min-height: 100dvh; overflow: hidden;
          color: var(--text-1, #effcf3);
          background:
            linear-gradient(180deg, rgba(4,13,9,.40) 0%, rgba(4,13,9,.66) 24%, rgba(5,14,9,.91) 55%, #07100d 100%),
            radial-gradient(900px 520px at 82% -8%, rgba(16,185,129,.18), transparent 62%),
            radial-gradient(680px 420px at -10% 30%, rgba(34,197,94,.09), transparent 62%),
            url("${MARKET_COMMODITY_IMAGE}") center top / cover no-repeat fixed;
        }
        .market-prices-page::before {
          content: ""; position: absolute; inset: 0; z-index: -1; pointer-events: none; opacity: .2;
          background-image: linear-gradient(rgba(148,163,184,.055) 1px, transparent 1px), linear-gradient(90deg, rgba(148,163,184,.055) 1px, transparent 1px);
          background-size: 54px 54px; mask-image: linear-gradient(to bottom, black, transparent 72%);
        }
        .market-shell { position: relative; width: min(100%, 1480px); margin: 0 auto; padding: 0 clamp(16px, 3.2vw, 48px) 56px; }
        .market-glass {
          border: 1px solid rgba(148,163,184,.14);
          background: linear-gradient(145deg, rgba(18,34,27,.88), rgba(9,20,15,.88));
          box-shadow: 0 20px 70px rgba(0,0,0,.18), inset 0 1px 0 rgba(255,255,255,.045);
          backdrop-filter: blur(18px); -webkit-backdrop-filter: blur(18px);
        }
        .market-topbar {
          position: sticky; top: 0; z-index: 30; display: flex; align-items: center; justify-content: space-between;
          gap: 14px; margin: 0 calc(clamp(16px, 3.2vw, 48px) * -1); padding: 13px clamp(16px, 3.2vw, 48px);
          border-bottom: 1px solid rgba(148,163,184,.12); background: rgba(6,16,11,.82);
          backdrop-filter: blur(22px); -webkit-backdrop-filter: blur(22px);
        }
        .market-brand-mark {
          display: grid; width: 40px; height: 40px; flex: 0 0 auto; place-items: center; border-radius: 13px;
          color: #a7f3d0; border: 1px solid rgba(52,211,153,.26);
          background: linear-gradient(145deg, rgba(16,185,129,.2), rgba(16,185,129,.055));
          box-shadow: 0 0 26px rgba(16,185,129,.12), inset 0 1px 0 rgba(255,255,255,.1);
        }
        .market-eyebrow { color: #6ee7b7; font-size: 10px; font-weight: 800; letter-spacing: .19em; text-transform: uppercase; }
        .market-hero { display: grid; grid-template-columns: minmax(0,1fr) auto; gap: 28px; align-items: end; padding: clamp(28px,4.5vw,58px) 0 28px; }
        .market-hero h1 { margin: 9px 0 0; font-size: clamp(34px,5vw,58px); line-height: 1.02; font-weight: 800; letter-spacing: -.055em; color: #f3fff7; }
        .market-hero-copy { max-width: 640px; margin-top: 13px; color: #9eb4a6; font-size: 14px; line-height: 1.7; }
        .market-latest { min-width: 205px; padding: 16px 18px; border-radius: 18px; text-align: right; }
        .market-live-dot { display: inline-block; width: 7px; height: 7px; border-radius: 50%; background: #34d399; box-shadow: 0 0 0 4px rgba(52,211,153,.11), 0 0 14px rgba(52,211,153,.6); }
        .market-panel-title { color: #e9f8ee; font-size: 13px; font-weight: 750; }
        .market-panel-label { color: #7f9888; font-size: 10px; letter-spacing: .12em; text-transform: uppercase; }
        .market-context { padding: 18px; border-radius: 22px; position: relative; overflow: hidden; }
        .market-context::after { content: ""; position: absolute; width: 240px; height: 240px; right: -110px; top: -150px; border-radius: 50%; background: rgba(16,185,129,.11); filter: blur(14px); pointer-events: none; }
        .market-context-cell { min-width: 0; border: 1px solid rgba(148,163,184,.12); background: rgba(255,255,255,.025); border-radius: 16px; padding: 14px 15px; }
        .market-context-value { display: flex; align-items: center; gap: 9px; min-width: 0; margin-top: 8px; color: #f0fff5; font-size: 15px; font-weight: 700; }
        .market-subtle { color: #91a99a; }
        .market-button {
          display: inline-flex; align-items: center; justify-content: center; gap: 8px; min-height: 40px;
          padding: 0 14px; border-radius: 12px; border: 1px solid rgba(110,231,183,.2);
          color: #b9f6d7; font-size: 12px; font-weight: 750;
          background: linear-gradient(135deg, rgba(16,185,129,.18), rgba(16,185,129,.07));
          transition: transform .22s cubic-bezier(.2,.75,.25,1), box-shadow .22s ease, border-color .22s ease, background .22s ease;
        }
        .market-button:hover { transform: translateY(-2px); border-color: rgba(110,231,183,.48); box-shadow: 0 10px 28px rgba(16,185,129,.15), 0 0 22px rgba(16,185,129,.08); }
        .market-button:active { transform: translateY(1px) scale(.98); }
        .market-button:disabled { opacity: .48; cursor: not-allowed; transform: none; box-shadow: none; }
        .market-input, .market-select {
          width: 100%; min-width: 0; height: 46px; border-radius: 13px; border: 1px solid rgba(148,163,184,.17);
          background: rgba(2,10,7,.44); color: #e8f7ed; padding: 0 13px; outline: none;
          transition: border-color .2s ease, box-shadow .2s ease, background .2s ease;
        }
        .market-input::placeholder { color: #668071; }
        .market-input.pl-10 { padding-left: 40px; }
        .market-input:focus, .market-select:focus { border-color: rgba(52,211,153,.65); box-shadow: 0 0 0 3px rgba(16,185,129,.1); background: rgba(2,10,7,.68); }
        .market-select {
          appearance: none; padding-right: 42px; cursor: pointer; color-scheme: dark;
          background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%2386efac' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E");
          background-repeat: no-repeat; background-position: right 14px center; background-size: 14px 14px;
        }
        .market-select:hover:not(:disabled) {
          border-color: rgba(110,231,183,.42); background-color: rgba(16,185,129,.055);
        }
        .market-select:focus-visible {
          outline: none; border-color: rgba(110,231,183,.72);
          box-shadow: 0 0 0 3px rgba(16,185,129,.13), 0 8px 24px rgba(16,185,129,.06);
        }
        .market-select:disabled { opacity: .55; cursor: not-allowed; }
        .market-select option { background: #102017; color: #e8f7ed; }
        .market-stat {
          min-width: 0; position: relative; isolation: isolate; overflow: hidden; border-radius: 18px; padding: 18px;
          border: 1px solid rgba(148,163,184,.16); background: #0a1710;
          box-shadow: inset 0 1px 0 rgba(255,255,255,.06), 0 14px 34px rgba(0,0,0,.16);
          transition: transform .24s ease, border-color .24s ease, box-shadow .24s ease;
        }
        .market-stat::before {
          content: ""; position: absolute; z-index: -1; inset: 0; opacity: .94;
          background-image:
            linear-gradient(90deg, rgba(5,15,9,.96) 0%, rgba(5,15,9,.88) 54%, rgba(5,15,9,.67) 100%),
            url("${MARKET_COMMODITY_IMAGE}");
          background-position: center, var(--market-image-position, center);
          background-size: cover, cover; background-repeat: no-repeat, no-repeat;
          transform: scale(1); transition: transform .55s ease, opacity .25s ease;
        }
        .market-stat > * { position: relative; z-index: 1; }
        .market-stat--records { --market-image-position: 13% 48%; }
        .market-stat--markets { --market-image-position: 50% 52%; }
        .market-stat--updated { --market-image-position: 86% 52%; }
        .market-stat:hover::before { transform: scale(1.045); opacity: 1; }
        .market-stat::after, .market-price-card::after {
          content: ""; position: absolute; inset: -1px; pointer-events: none; opacity: 0; transform: translateX(-110%);
          background: linear-gradient(110deg, transparent 25%, rgba(167,243,208,.09) 48%, transparent 68%);
          transition: transform .65s ease, opacity .2s ease;
        }
        .market-stat:hover, .market-price-card:hover { transform: translateY(-4px); border-color: rgba(52,211,153,.3); box-shadow: 0 18px 40px rgba(0,0,0,.22), 0 0 28px rgba(16,185,129,.07); }
        .market-stat:hover::after, .market-price-card:hover::after { opacity: 1; transform: translateX(110%); }
        .market-price-card {
          position: relative; overflow: hidden; border: 1px solid rgba(148,163,184,.14); border-radius: 20px; padding: 18px;
          background: linear-gradient(145deg, rgba(18,34,27,.88), rgba(8,19,14,.9));
          box-shadow: 0 15px 42px rgba(0,0,0,.13), inset 0 1px 0 rgba(255,255,255,.045);
          transition: transform .24s ease, border-color .24s ease, box-shadow .24s ease;
        }
        .market-price-main { border: 1px solid rgba(52,211,153,.16); border-radius: 15px; padding: 15px; background: linear-gradient(110deg, rgba(16,185,129,.13), rgba(16,185,129,.035)); }
        .market-metric { border-left: 1px solid rgba(148,163,184,.13); padding-left: 12px; min-width: 0; }
        .market-section-kicker { color: #6ee7b7; font-size: 10px; font-weight: 800; letter-spacing: .15em; text-transform: uppercase; }
        .market-input-label { display: block; margin-bottom: 8px; color: #8da797; font-size: 11px; font-weight: 700; }
        .market-alert { border-radius: 15px; padding: 13px 15px; border: 1px solid rgba(245,158,11,.22); background: rgba(245,158,11,.07); color: #fcd9a0; font-size: 12px; }
        .market-footer-link { color: #8bf0bf; font-weight: 750; font-size: 12px; transition: color .2s ease; }
        .market-footer-link:hover { color: #d1fae5; }
        @media (max-width: 760px) {
          .market-hero { grid-template-columns: 1fr; gap: 18px; align-items: start; }
          .market-latest { width: 100%; text-align: left; }
          .market-context { padding: 14px; }
          .market-topbar { padding-top: 10px; padding-bottom: 10px; }
        }
        @media (prefers-reduced-motion: reduce) {
          .market-button, .market-stat, .market-price-card, .market-stat::after, .market-price-card::after { transition: none !important; }
        }
      `}</style>

      <div className="market-shell">
        <header className="market-topbar">
          <div className="flex min-w-0 items-center gap-3">
            <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} drawerOnDesktop />
            <button type="button" onClick={onBack} aria-label="Back to home" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border transition hover:-translate-x-0.5"
              style={{ borderColor: "rgba(148,163,184,.16)", color: "#a7bdb0", background: "rgba(255,255,255,.025)" }}>
              <ArrowLeft size={18} />
            </button>
            <div className="market-brand-mark"><TrendingUp size={19} /></div>
            <div className="min-w-0">
              <p className="truncate text-sm font-extrabold tracking-[.12em] text-emerald-50">SENSOTECH</p>
              <p className="truncate text-[10px] tracking-wide text-emerald-100/45">ECONOMICS & MARKET INTELLIGENCE</p>
            </div>
          </div>
          <button type="button" onClick={() => void loadReport(true)} disabled={loading || refreshing} className="sens-secondary-button sens-secondary-button--compact market-button shrink-0">
            <RefreshCw size={14} className={refreshing ? "animate-spin" : ""} />
            <span className="hidden sm:inline">{copy.refresh}</span>
          </button>
        </header>

        <section className="market-hero">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <span className="market-eyebrow">SENSOTECH · {copy.source}</span>
              <span className="inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-[10px] font-bold text-emerald-200"
                style={{ borderColor: "rgba(52,211,153,.24)", background: "rgba(16,185,129,.09)" }}>
                <span className="market-live-dot" /> {copy.report}
              </span>
            </div>
            <h1>{copy.title}</h1>
            <p className="market-hero-copy">{copy.subtitle}</p>
          </div>
          {snapshot && (
            <div className="market-glass market-latest">
              <p className="market-panel-label">{copy.latestRecord}</p>
              <p className="mt-2 text-2xl font-extrabold tracking-tight text-emerald-50 tabular-nums">{formatDate(snapshot.latestRecordDate, locale)}</p>
              <p className="mt-2 flex items-center justify-end gap-2 text-[10px] text-emerald-100/45">
                <span className="market-live-dot" /> MSAMB · {snapshot.cacheStatus === "stale" ? copy.stale : snapshot.cacheStatus === "cached" ? copy.cached : "Report"}
              </p>
            </div>
          )}
        </section>

        {snapshot?.warning && <div role="status" className="market-alert mb-4">{snapshot.warning}</div>}
        {snapshot?.cacheStatus === "stale" && !snapshot.warning && <div role="status" className="market-alert mb-4">{copy.stale}</div>}
        {error && (
          <div role="alert" className="mb-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border p-4"
            style={{ borderColor: "rgba(248,113,113,.24)", background: "rgba(127,29,29,.14)" }}>
            <div>
              <p className="text-sm font-bold text-red-200">{copy.errorTitle}</p>
              <p className="mt-1 text-xs text-red-100/70">{error}</p>
            </div>
            <button type="button" onClick={() => void loadReport(true)} className="sens-secondary-button sens-secondary-button--compact market-button">{copy.retry}</button>
          </div>
        )}

        <section className="market-glass market-context mb-6">
          <div className="relative z-[1]">
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="market-section-kicker">{copy.farmerContext}</p>
                <h2 className="mt-1 text-base font-bold text-emerald-50">{copy.farmerContext}</h2>
              </div>
              <span className="rounded-full border px-3 py-1.5 text-[10px] font-semibold text-emerald-100/70"
                style={{ borderColor: "rgba(148,163,184,.14)", background: "rgba(255,255,255,.025)" }}>
                {currentFarmName}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              <div className="market-context-cell">
                <div className="flex items-center justify-between gap-2">
                  <p className="market-panel-label">{copy.locationLabel}</p>
                  {!editingLocation && (
                    <button type="button" onClick={() => { setLocationDraft(marketLocation); setEditingLocation(true); setContextSaveError(""); }}
                      className="sens-secondary-button sens-secondary-button--text text-[11px] font-bold">{copy.change}</button>
                  )}
                </div>
                {editingLocation ? (
                  <div className="mt-3">
                    <input value={locationDraft} onChange={(event) => setLocationDraft(event.target.value)} placeholder={copy.locationPlaceholder}
                      maxLength={180} className="market-input" />
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => void saveLocation()} disabled={savingContext || !locationDraft.trim()} aria-busy={savingContext} className="market-button">{copy.save}</button>
                      <button type="button" onClick={() => { setEditingLocation(false); setLocationDraft(marketLocation); }} className="sens-secondary-button sens-secondary-button--compact rounded-xl px-3 text-xs font-semibold">{copy.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <p className="market-context-value"><MapPin size={16} className="shrink-0 text-emerald-300" /><span className="truncate">{marketLocation || copy.notSet}</span></p>
                )}
              </div>

              <div className="market-context-cell">
                <div className="flex items-center justify-between gap-2">
                  <p className="market-panel-label">{copy.cropLabel}</p>
                  {!editingCrop && (
                    <button type="button" onClick={() => { setCropDraft(crop); setEditingCrop(true); setContextSaveError(""); }}
                      className="sens-secondary-button sens-secondary-button--text text-[11px] font-bold">{copy.change}</button>
                  )}
                </div>
                {editingCrop ? (
                  <div className="mt-3">
                    <input value={cropDraft} onChange={(event) => setCropDraft(event.target.value)} placeholder={copy.cropPlaceholder}
                      maxLength={80} className="market-input" />
                    <div className="mt-3 flex gap-2">
                      <button type="button" onClick={() => void saveCrop()} disabled={savingContext} aria-busy={savingContext} className="market-button">{copy.save}</button>
                      <button type="button" onClick={() => { setEditingCrop(false); setCropDraft(crop); }} className="sens-secondary-button sens-secondary-button--compact rounded-xl px-3 text-xs font-semibold">{copy.cancel}</button>
                    </div>
                  </div>
                ) : (
                  <p className="market-context-value"><BarChart3 size={16} className="shrink-0 text-emerald-300" /><span className="truncate">{crop || copy.notSet}</span></p>
                )}
              </div>
            </div>
            {contextSaveError && <p role="alert" className="mt-3 text-xs text-red-300">{contextSaveError}</p>}
            <p className="mt-3 text-[10px] leading-5 text-emerald-100/40">
              {hasLocationMatch ? copy.locationMatchedHint : copy.locationFallbackHint}
            </p>
          </div>
        </section>

        <section className="mb-6 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="market-stat market-stat--records">
            <div className="flex items-center justify-between gap-3">
              <p className="market-panel-label">{copy.records}</p>
              <BarChart3 size={18} className="text-emerald-300" />
            </div>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-50 tabular-nums">{loading ? "—" : filteredRecords.length.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-[10px] text-emerald-100/40">MSAMB</p>
          </div>
          <div className="market-stat market-stat--markets">
            <div className="flex items-center justify-between gap-3">
              <p className="market-panel-label">{copy.markets}</p>
              <MapPin size={18} className="text-emerald-300" />
            </div>
            <p className="mt-3 text-3xl font-extrabold tracking-tight text-emerald-50 tabular-nums">{loading ? "—" : marketCount.toLocaleString("en-IN")}</p>
            <p className="mt-1 text-[10px] text-emerald-100/40">{copy.market}</p>
          </div>
          <div className="market-stat market-stat--updated">
            <div className="flex items-center justify-between gap-3">
              <p className="market-panel-label">{copy.fetchedAt}</p>
              <Clock3 size={18} className="text-emerald-300" />
            </div>
            <p className="mt-3 text-xl font-extrabold tracking-tight text-emerald-50 tabular-nums">{loading ? "—" : retrievedAt}</p>
            <p className="mt-1 text-[10px] text-emerald-100/40">{snapshot?.cacheStatus === "stale" ? copy.stale : snapshot?.cacheStatus === "cached" ? copy.cached : "MSAMB"}</p>
          </div>
        </section>

        <section className="market-glass rounded-[22px] p-4 sm:p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="market-section-kicker">{copy.search}</p>
              <h2 className="mt-1 text-base font-bold text-emerald-50">{copy.search}</h2>
            </div>
            <span className="rounded-full border px-3 py-1.5 text-[10px] font-semibold text-emerald-100/55"
              style={{ borderColor: "rgba(148,163,184,.13)", background: "rgba(255,255,255,.025)" }}>
              {crop || copy.allCommodities}
            </span>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-[minmax(0,1.25fr)_minmax(180px,.8fr)_minmax(180px,.8fr)]">
            <label>
              <span className="market-input-label">{copy.search}</span>
              <span className="relative block">
                <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-emerald-100/35" />
                <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder={copy.searchPlaceholder}
                  className="market-input pl-10" />
              </span>
            </label>
            <label>
              <span className="market-input-label">{copy.market}</span>
              <select value={marketFilter} onChange={(event) => setMarketFilter(event.target.value)} aria-label={copy.market} className="market-select">
                <option value="all">{copy.allMarkets}</option>
                {marketOptions.map((market) => <option key={market} value={market}>{market}</option>)}
              </select>
            </label>
            <label>
              <span className="market-input-label">{copy.sort}</span>
              <select value={sortOrder} onChange={(event) => setSortOrder(event.target.value as "source" | "high" | "low")} aria-label={copy.sort} className="market-select">
                <option value="source">{copy.sourceOrder}</option>
                <option value="high">{copy.highToLow}</option>
                <option value="low">{copy.lowToHigh}</option>
              </select>
            </label>
          </div>
        </section>

        <div className="mt-8 flex flex-wrap items-end justify-between gap-3">
          <div>
            <p className="market-section-kicker">{copy.source}</p>
            <h2 className="mt-1 text-xl font-extrabold tracking-tight text-emerald-50">{copy.report}</h2>
          </div>
          {snapshot && (
            <p className="text-[10px] text-emerald-100/45 tabular-nums">
              {copy.reportFrom}: {formatDate(snapshot.reportDateFrom, locale)} {copy.to} {formatDate(snapshot.reportDateTo, locale)}
            </p>
          )}
        </div>

        {loading && (
          <div className="market-glass mt-4 rounded-[22px] p-10 text-center">
            <RefreshCw size={22} className="mx-auto animate-spin text-emerald-300" />
            <p className="mt-3 text-sm text-emerald-50/70">{copy.loading}</p>
          </div>
        )}
        {!loading && !error && filteredRecords.length === 0 && (
          <div className="market-glass mt-4 rounded-[22px] p-10 text-center">
            <Search size={24} className="mx-auto text-emerald-100/35" />
            <p className="mt-3 text-sm text-emerald-50/65">{snapshot?.recordCount ? copy.noResults : copy.noData}</p>
          </div>
        )}
        {!loading && filteredRecords.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2 2xl:grid-cols-3">
            {filteredRecords.map((record, index) => (
              <article key={`${record.reportDate}-${record.commodity}-${record.market}-${record.variety ?? "na"}-${index}`} className="market-price-card">
                <div className="relative z-[1]">
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="market-section-kicker">{record.variety ?? copy.gradeNotListed}</p>
                      <h3 className="mt-1 truncate text-lg font-extrabold tracking-tight text-emerald-50">{record.commodity}</h3>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-emerald-100/55">
                        <MapPin size={13} className="shrink-0 text-emerald-300" />
                        <span className="truncate">{record.market}</span>
                      </p>
                    </div>
                    <span className="shrink-0 rounded-lg border px-2.5 py-1.5 text-[10px] font-semibold text-emerald-100/55 tabular-nums"
                      style={{ borderColor: "rgba(148,163,184,.14)", background: "rgba(255,255,255,.025)" }}>
                      {formatDate(record.reportDate, locale)}
                    </span>
                  </div>

                  <div className="market-price-main mt-5 flex flex-wrap items-end justify-between gap-3">
                    <div>
                      <p className="market-section-kicker">{copy.average}</p>
                      <p className="mt-1 text-3xl font-extrabold tracking-[-.04em] text-emerald-50 tabular-nums">{formatPrice(record.averagePrice)}</p>
                    </div>
                    <span className="rounded-lg border px-2.5 py-1.5 text-[10px] font-bold text-emerald-200/80"
                      style={{ borderColor: "rgba(52,211,153,.16)", background: "rgba(16,185,129,.06)" }}>
                      / {record.unit || copy.unitNotReported}
                    </span>
                  </div>

                  <div className="mt-5 grid grid-cols-3 gap-2">
                    <div className="market-metric">
                      <p className="text-[10px] text-emerald-100/45">{copy.minimum}</p>
                      <p className="mt-1 text-sm font-bold text-emerald-50 tabular-nums">{formatPrice(record.minimumPrice)}</p>
                    </div>
                    <div className="market-metric">
                      <p className="text-[10px] text-emerald-100/45">{copy.maximum}</p>
                      <p className="mt-1 text-sm font-bold text-emerald-50 tabular-nums">{formatPrice(record.maximumPrice)}</p>
                    </div>
                    <div className="market-metric">
                      <p className="text-[10px] text-emerald-100/45">{copy.arrivals}</p>
                      <p className="mt-1 text-sm font-bold text-emerald-50 tabular-nums">{formatInteger(record.arrivals)}</p>
                      <p className="mt-0.5 text-[9px] text-emerald-100/35">{record.unit}</p>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}

        <section className="market-glass mt-8 rounded-[22px] p-5 sm:p-6">
          <div className="flex items-center gap-2">
            <TrendingUp size={18} className="text-emerald-300" />
            <h2 className="text-sm font-bold text-emerald-50">{copy.sourceNotesTitle}</h2>
          </div>
          <p className="mt-3 text-xs leading-6 text-emerald-100/60">{copy.sourceNote}</p>
          <p className="mt-2 text-xs leading-6 text-emerald-100/60">{copy.averageNote}</p>
          <p className="mt-2 text-xs leading-6 text-emerald-100/60">{copy.saleNote}</p>
          <div className="mt-4 flex flex-wrap gap-x-5 gap-y-3">
            <a href="https://www.msamb.com/Sakal.aspx" target="_blank" rel="noopener noreferrer" className="market-footer-link inline-flex items-center gap-2">
              {copy.msambLink} <ExternalLink size={12} />
            </a>
            <a href="https://agmarknet.gov.in/" target="_blank" rel="noopener noreferrer" className="market-footer-link inline-flex items-center gap-2">
              {copy.agmarknetLink} <ExternalLink size={12} />
            </a>
          </div>
          <p className="mt-5 border-t border-white/[0.07] pt-4 text-[10px] text-emerald-100/35">
            Commodity photo: <a href="https://unsplash.com/photos/a-bunch-of-bags-filled-with-different-types-of-food-KlEQHVJ6yYY" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 transition hover:text-emerald-100/70">Bernd Dittrich / Unsplash</a>
            <span className="mx-1.5">·</span>
            <a href="https://unsplash.com/license" target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 transition hover:text-emerald-100/70">Unsplash License</a>
          </p>
        </section>
      </div>
      </main>
    </>
  );
}
