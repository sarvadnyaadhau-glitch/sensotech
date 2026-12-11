import { Router, type IRouter } from "express";

interface NewsItem {
  id: string;
  title: string;
  summary: string;
  source: string;
  category: string;
  url: string;
  publishedAt: string | null;
}

interface NewsFeed {
  source: string;
  category: string;
  url: string;
  agricultureOnly: boolean;
}

interface NewsCache {
  items: NewsItem[];
  cachedAt: number;
  isPartial: boolean;
}

const FEEDS: NewsFeed[] = [
  {
    source: "Press Information Bureau (PIB)",
    category: "Government",
    url: "https://pib.gov.in/RssMain.aspx?ModId=6&Lang=1&Regid=1",
    agricultureOnly: true,
  },
  {
    source: "ET Agriculture",
    category: "Agriculture",
    url: "https://agriculture.economictimes.indiatimes.com/rss/recentstories",
    agricultureOnly: false,
  },
  {
    source: "ET Agriculture",
    category: "Agri-tech",
    url: "https://agriculture.economictimes.indiatimes.com/rss/agri-tech-and-innovation",
    agricultureOnly: false,
  },
  {
    source: "ET Agriculture",
    category: "Markets & Trade",
    url: "https://agriculture.economictimes.indiatimes.com/rss/markets-and-trade",
    agricultureOnly: false,
  },
  {
    source: "ET Agriculture",
    category: "Policy & Rural Economy",
    url: "https://agriculture.economictimes.indiatimes.com/rss/policy-and-rural-economy",
    agricultureOnly: false,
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
];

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
  const textLink = readTag(itemXml, "link");
  if (textLink) {
    const cleaned = cleanXmlText(textLink);
    if (cleaned) return cleaned;
  }

  const atomLink = itemXml.match(
    /<link\b[^>]*href=["']([^"']+)["'][^>]*>/i,
  );
  return atomLink?.[1] ? decodeXmlEntities(atomLink[1]).trim() : null;
}

function isSafeArticleUrl(value: string): string | null {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return null;
    return url.toString();
  } catch {
    return null;
  }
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

function parseFeed(xml: string, feed: NewsFeed): NewsItem[] {
  const entries =
    xml.match(/<(?:item|entry)\b[^>]*>[\s\S]*?<\/(?:item|entry)\s*>/gi) ??
    [];

  return entries.flatMap((entry): NewsItem[] => {
    const titleValue = readTag(entry, "title");
    const linkValue = readArticleLink(entry);
    if (!titleValue || !linkValue) return [];

    const title = cleanXmlText(titleValue).slice(0, 240);
    const url = isSafeArticleUrl(linkValue);
    if (!title || !url) return [];

    const summaryValue =
      readTag(entry, "description") ??
      readTag(entry, "summary") ??
      readTag(entry, "content:encoded") ??
      readTag(entry, "content");
    const summary = summaryValue
      ? cleanXmlText(summaryValue).slice(0, 360)
      : "";

    if (
      feed.agricultureOnly &&
      !AGRICULTURE_TERMS.some((term) =>
        `${title} ${summary}`.toLowerCase().includes(term),
      )
    ) {
      return [];
    }

    const publishedAt = parsePublishedDate(entry);
    const id = url.replace(/#.*$/, "");
    return [
      {
        id,
        title,
        summary,
        source: feed.source,
        category: feed.category,
        url,
        publishedAt,
      },
    ];
  });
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

function uniqueAndSort(items: NewsItem[]): NewsItem[] {
  const unique = new Map<string, NewsItem>();

  for (const item of items) {
    const key = item.url.toLowerCase().replace(/[?#].*$/, "");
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

router.get("/", async (_req, res) => {
  const now = Date.now();

  if (newsCache && now - newsCache.cachedAt < CACHE_TTL_MS) {
    res.setHeader("Cache-Control", "private, max-age=300");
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
      res.setHeader("Cache-Control", "private, max-age=60");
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

  res.setHeader("Cache-Control", "private, max-age=300");
  res.json({
    items,
    fetchedAt: new Date(newsCache.cachedAt).toISOString(),
    isStale: false,
    isPartial: newsCache.isPartial,
  });
});

export default router;
