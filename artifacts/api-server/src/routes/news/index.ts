import { Router, type IRouter } from "express";

interface NewsItem {
  id: string;
  videoId: string;
  title: string;
  summary: string;
  source: string;
  category: NewsCategory;
  url: string;
  thumbnailUrl: string;
  publishedAt: string | null;
}

export type NewsCategory =
  | "Government Schemes"
  | "Farming News"
  | "Farmer Recommendations";

export interface NewsFeed {
  source: string;
  url: string;
}

interface NewsCache {
  items: NewsItem[];
  cachedAt: number;
  isPartial: boolean;
}

const FEEDS: NewsFeed[] = [
  {
    source: "DD Kisan",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCnDfmcUyhgJp6xC1LmBLfUg",
  },
  {
    source: "PIB India",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCGn6a5SI8SNlj7WylmPD6GQ",
  },
  {
    source: "Krishi Jagran",
    url: "https://www.youtube.com/feeds/videos.xml?channel_id=UCy5uIHLkQrHYd6Dj8CsqHrw",
  },
];

const CACHE_TTL_MS = 15 * 60 * 1000;
const STALE_CACHE_MAX_AGE_MS = 24 * 60 * 60 * 1000;
const MAX_ITEMS = 40;
const AGRICULTURE_TERMS = [
  "agri",
  "agriculture",
  "farmer",
  "farming",
  "farmers",
  "crop",
  "crops",
  "seed",
  "fertilizer",
  "fertiliser",
  "irrigation",
  "soil",
  "mandi",
  "msp",
  "kharif",
  "rabi",
  "pesticide",
  "horticulture",
  "dairy",
  "livestock",
  "tractor",
  "monsoon",
  "weather",
  "rainfall",
  "wheat",
  "rice",
  "cotton",
  "soybean",
  "sugarcane",
  "onion",
  "procurement",
  "pm-kisan",
  "fpo",
  "rural economy",
  "food processing",
  "organic farming",
  "किसान",
  "कृषि",
  "खेती",
  "फसल",
  "सिंचाई",
  "मिट्टी",
  "उर्वरक",
  "खाद",
  "शेतकरी",
  "शेती",
  "पीक",
  "सिंचन",
  "माती",
  "खत",
  "हवामान",
  "पाऊस",
  "शेतकऱ्य",
  "शेतकऱ्यांसाठी",
  "शेतकऱ्यांना",
  "पिक",
  "पिकांसाठी",
  "शेतमाल",
  "बाजारभाव",
];

const SPECIFIC_FARMER_SCHEME_TERMS = [
  "pm-kisan",
  "pm kisan",
  "pmkisan",
  "pmfby",
  "pradhan mantri fasal bima",
  "kisan credit card",
  "प्रधानमंत्री किसान सम्मान निधि",
  "पीएम किसान",
  "किसान क्रेडिट कार्ड",
  "प्रधानमंत्री फसल बीमा",
  "प्रधानमंत्री पीक विमा",
];

const GOVERNMENT_SCHEME_TERMS = [
  "scheme",
  "yojana",
  "subsidy",
  "financial assistance",
  "beneficiary",
  "registration",
  "eligibility",
  "e-kyc",
  "loan waiver",
  "अनुदान",
  "सब्सिडी",
  "लाभार्थी",
  "पात्रता",
  "नोंदणी",
  "कर्जमाफी",
  "पीक विमा",
  "पिक विमा",
  "नुकसान भरपाई",
  "ई-केवायसी",
  "योजना",
  "हप्ता",
  "किस्त",
];

const FARMER_RECOMMENDATION_TERMS = [
  "advisory",
  "recommendation",
  "recommended",
  "how to",
  "farmer guide",
  "farmer tips",
  "tips for farmers",
  "best practices",
  "crop management",
  "pest control",
  "disease control",
  "plant protection",
  "fertilizer",
  "fertiliser",
  "irrigation",
  "sowing",
  "seed treatment",
  "spraying",
  "harvesting",
  "soil health",
  "weather advisory",
  "rain advisory",
  "कृषि सलाह",
  "किसान सलाह",
  "किसानों के लिए सलाह",
  "खेती के उपाय",
  "फसल प्रबंधन",
  "कीट नियंत्रण",
  "रोग नियंत्रण",
  "खाद",
  "उर्वरक",
  "सिंचाई",
  "बुवाई",
  "बीज उपचार",
  "छिड़काव",
  "मौसम सलाह",
  "शेतकरी सल्ला",
  "कृषी सल्ला",
  "पीक व्यवस्थापन",
  "कीड नियंत्रण",
  "रोग व्यवस्थापन",
  "फवारणी",
  "खत व्यवस्थापन",
  "सिंचन",
  "पेरणी",
  "काढणी",
  "हवामान सल्ला",
];

const EXCLUDED_CONTENT_FORMAT_TERMS = [
  "podcast",
  "podcasts",
  "interview",
  "interviews",
  "talk show",
  "talk-show",
  "webinar",
  "webinars",
  "panel discussion",
  "live discussion",
  "live stream",
  "live streaming",
  "chat show",
  "debate",
  "full episode",
  "पॉडकास्ट",
  "इंटरव्यू",
  "साक्षात्कार",
  "मुलाखत",
  "चर्चासत्र",
  "परिचर्चा",
];
  "episode",
  "ep.",
  "livestream",
  "radio show",
  "conversation with",
  "discussion with",

function hasAnyTerm(text: string, terms: string[]): boolean {
  return terms.some((term) => text.includes(term));
}

export function classifyNewsContent(
  title: string,
  summary: string,
): NewsCategory | null {
  const text = `${title} ${summary}`.toLocaleLowerCase("en-IN").replace(/\s+/g, " ").trim();

  // Format exclusions take priority, even when a podcast mentions farming keywords.
  if (hasAnyTerm(text, EXCLUDED_CONTENT_FORMAT_TERMS)) return null;

  const hasFarmerContext = hasAnyTerm(text, AGRICULTURE_TERMS);
  const hasSpecificFarmerScheme = hasAnyTerm(text, SPECIFIC_FARMER_SCHEME_TERMS);

  if (
    hasSpecificFarmerScheme ||
    (hasFarmerContext && hasAnyTerm(text, GOVERNMENT_SCHEME_TERMS))
  ) {
    return "Government Schemes";
  }

  if (
    hasFarmerContext &&
    hasAnyTerm(text, FARMER_RECOMMENDATION_TERMS)
  ) {
    return "Farmer Recommendations";
  }

  if (hasFarmerContext) return "Farming News";
  return null;
}

let newsCache: NewsCache | null = null;

function decodeCodePoint(value: string, radix: number): string {
  const codePoint = Number.parseInt(value, radix);
  if (
    !Number.isInteger(codePoint) ||
    codePoint < 0 ||
    codePoint > 0x10ffff ||
    (codePoint >= 0xd800 && codePoint <= 0xdfff)
  ) {
    return "";
  }
  return String.fromCodePoint(codePoint);
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&apos;|&#39;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&nbsp;/gi, " ")
    .replace(/&#(\d+);/g, (_match, decimal: string) =>
      decodeCodePoint(decimal, 10),
    )
    .replace(/&#x([\da-f]+);/gi, (_match, hex: string) =>
      decodeCodePoint(hex, 16),
    );
}

function cleanXmlText(value: string): string {
  const withoutCdata = value.replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, "$1");
  const decoded = decodeXmlEntities(withoutCdata);
  const withoutMarkup = decoded.replace(/<[^>]*>/g, " ");
  return decodeXmlEntities(withoutMarkup).replace(/\s+/g, " ").trim();
}

function readTag(xml: string, tagName: string): string | null {
  const escapedTagName = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = xml.match(
    new RegExp(
      `<${escapedTagName}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escapedTagName}\\s*>`,
      "i",
    ),
  );
  return match?.[1] ?? null;
}

function readArticleLink(itemXml: string): string | null {
  const alternateLink = itemXml.match(
    /<link\b(?=[^>]*\brel=["']alternate["'])[^>]*\bhref=["']([^"']+)["'][^>]*\/?\s*>/i,
  );
  if (alternateLink?.[1]) {
    return decodeXmlEntities(alternateLink[1]).trim();
  }

  const textLink = readTag(itemXml, "link");
  if (textLink) {
    const cleaned = cleanXmlText(textLink);
    if (cleaned) return cleaned;
  }

  return null;
}

function parsePublishedDate(itemXml: string): string | null {
  const rawDate =
    readTag(itemXml, "pubDate") ??
    readTag(itemXml, "published") ??
    readTag(itemXml, "updated") ??
    readTag(itemXml, "dc:date") ??
    readTag(itemXml, "date");

  if (!rawDate) return null;
  const parsed = new Date(cleanXmlText(rawDate));
  return Number.isNaN(parsed.getTime()) ? null : parsed.toISOString();
}

export function parseFeed(xml: string, feed: NewsFeed): NewsItem[] {
  const entries =
    xml.match(/<(?:item|entry)\b[^>]*>[\s\S]*?<\/(?:item|entry)\s*>/gi) ?? [];

  return entries.flatMap((entry): NewsItem[] => {
    const titleValue = readTag(entry, "title");
    const rawVideoId =
      readTag(entry, "yt:videoId") ?? readTag(entry, "videoId");
    if (!titleValue || !rawVideoId) return [];

    const title = cleanXmlText(titleValue).slice(0, 240);
    const videoId = cleanXmlText(rawVideoId).trim();
    const feedVideoLink = readArticleLink(entry);
    if (
      !title ||
      !/^[A-Za-z0-9_-]{11}$/.test(videoId) ||
      !feedVideoLink
    ) {
      return [];
    }

    try {
      const parsedLink = new URL(feedVideoLink);
      const watchVideoId =
        parsedLink.pathname === "/watch"
          ? parsedLink.searchParams.get("v")
          : null;
      const shortsMatch = parsedLink.pathname.match(
        /^\/shorts\/([A-Za-z0-9_-]{11})\/?$/,
      );
      const linkedVideoId = watchVideoId ?? shortsMatch?.[1] ?? null;

      if (
        parsedLink.protocol !== "https:" ||
        parsedLink.hostname !== "www.youtube.com" ||
        linkedVideoId !== videoId
      ) {
        return [];
      }
    } catch {
      return [];
    }

    const summaryValue =
      readTag(entry, "media:description") ??
      readTag(entry, "summary") ??
      readTag(entry, "description");
    const summary = summaryValue
      ? cleanXmlText(summaryValue).slice(0, 360)
      : "";
    const category = classifyNewsContent(title, summary);

    // Only farmer-useful schemes, agriculture reporting, and actionable advice pass.
    if (!category) return [];

    const thumbnailMatch = entry.match(
      /<media:thumbnail\b[^>]*\burl=["']([^"']+)["'][^>]*\/?\s*>/i,
    );
    const suppliedThumbnail = thumbnailMatch?.[1]
      ? decodeXmlEntities(thumbnailMatch[1]).trim()
      : "";
    const thumbnailUrl = isSafeYoutubeThumbnail(suppliedThumbnail)
      ? suppliedThumbnail
      : `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`;

    const publishedAt = parsePublishedDate(entry);
    const url = `https://www.youtube.com/watch?v=${videoId}`;

    return [
      {
        id: videoId,
        videoId,
        title,
        summary,
        source: feed.source,
        category,
        url,
        thumbnailUrl,
        publishedAt,
      },
    ];
  });
}

function isSafeYoutubeThumbnail(value: string): boolean {
  try {
    const url = new URL(value);
    return (
      url.protocol === "https:" &&
      (url.hostname === "i.ytimg.com" ||
        url.hostname === "img.youtube.com")
    );
  } catch {
    return false;
  }
}

async function fetchFeed(feed: NewsFeed): Promise<NewsItem[]> {
  const response = await fetch(feed.url, {
    headers: {
      Accept: "application/rss+xml, application/xml, text/xml;q=0.9, */*;q=0.8",
      "User-Agent": "SENSOTECH-News/1.0",
    },
    signal: AbortSignal.timeout(10_000),
  });

  if (!response.ok) {
    throw new Error(`News feed responded with HTTP ${response.status}`);
  }

  const contentLength = Number(response.headers.get("content-length") ?? 0);
  if (contentLength > 5_000_000) {
    throw new Error("News feed response was unexpectedly large");
  }

  const xml = await response.text();
  if (xml.length > 5_000_000) {
    throw new Error("News feed response was unexpectedly large");
  }

  return parseFeed(xml, feed);
}

export function uniqueAndSort(items: NewsItem[]): NewsItem[] {
  const unique = new Map<string, NewsItem>();

  for (const item of items) {
    // The YouTube video ID is the stable identity. Removing query strings from
    // watch URLs would strip "v=<id>" and collapse every video into one card.
    const key = item.videoId.toLowerCase();
    if (!unique.has(key)) unique.set(key, item);
  }

  return [...unique.values()]
    .sort((a, b) => {
      const aDate = a.publishedAt ? Date.parse(a.publishedAt) : 0;
      const bDate = b.publishedAt ? Date.parse(b.publishedAt) : 0;
      return bDate - aDate;
    })
    .slice(0, MAX_ITEMS);
}

const router: IRouter = Router();

router.get("/", async (req, res) => {
  const now = Date.now();
  const forceRefresh = req.query.refresh === "1";

  if (!forceRefresh && newsCache && now - newsCache.cachedAt < CACHE_TTL_MS) {
    res.setHeader("Cache-Control", "private, no-store");
    res.json({
      items: newsCache.items,
      fetchedAt: new Date(newsCache.cachedAt).toISOString(),
      isStale: false,
      isPartial: newsCache.isPartial,
    });
    return;
  }

  const results = await Promise.allSettled(FEEDS.map(fetchFeed));
  const successfulFeeds = results.filter(
    (result): result is PromiseFulfilledResult<NewsItem[]> =>
      result.status === "fulfilled",
  );
  const failedFeedCount = results.length - successfulFeeds.length;

  if (successfulFeeds.length === 0) {
    if (newsCache && now - newsCache.cachedAt < STALE_CACHE_MAX_AGE_MS) {
      res.setHeader("Cache-Control", "private, no-store");
      res.json({
        items: newsCache.items,
        fetchedAt: new Date(newsCache.cachedAt).toISOString(),
        isStale: true,
        isPartial: true,
      });
      return;
    }

    res.status(502).json({
      error: "Agriculture news sources are temporarily unavailable.",
      items: [],
      fetchedAt: null,
      isStale: false,
      isPartial: true,
    });
    return;
  }

  const items = uniqueAndSort(successfulFeeds.flatMap((result) => result.value));

  if (
    items.length === 0 &&
    failedFeedCount > 0 &&
    newsCache &&
    now - newsCache.cachedAt < STALE_CACHE_MAX_AGE_MS
  ) {
    res.setHeader("Cache-Control", "private, max-age=60");
    res.json({
      items: newsCache.items,
      fetchedAt: new Date(newsCache.cachedAt).toISOString(),
      isStale: true,
      isPartial: true,
    });
    return;
  }

  newsCache = {
    items,
    cachedAt: Date.now(),
    isPartial: failedFeedCount > 0,
  };

  res.setHeader("Cache-Control", "private, no-store");
  res.json({
    items,
    fetchedAt: new Date(newsCache.cachedAt).toISOString(),
    isStale: false,
    isPartial: newsCache.isPartial,
  });
});

export default router;
