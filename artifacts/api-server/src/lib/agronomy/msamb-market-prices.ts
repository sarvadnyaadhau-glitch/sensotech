const MSAMB_DAILY_REPORT_URL = "https://www.msamb.com/Sakal.aspx";
const MAX_HTML_CHARACTERS = 3_000_000;
const MAX_RECORDS = 2_000;
const CACHE_TTL_MS = 5 * 60 * 1_000;
const STALE_CACHE_LIMIT_MS = 6 * 60 * 60 * 1_000;

export type MsambMarketPriceRecord = {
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

export type MsambMarketPriceSnapshot = {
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
  records: MsambMarketPriceRecord[];
};

let cachedSnapshot: MsambMarketPriceSnapshot | null = null;
let cachedAt = 0;

function decodeHtmlEntities(value: string): string {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&amp;/gi, "&")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&#(\d+);/g, (_match, code: string) => {
      const point = Number(code);
      return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    })
    .replace(/&#x([0-9a-f]+);/gi, (_match, code: string) => {
      const point = Number.parseInt(code, 16);
      return point >= 0 && point <= 0x10ffff ? String.fromCodePoint(point) : "";
    });
}

function cellText(value: string): string {
  return decodeHtmlEntities(
    value
      .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, " ")
      .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, " ")
      .replace(/<br\s*\/?>/gi, " ")
      .replace(/<[^>]*>/g, " "),
  ).replace(/\s+/g, " ").trim();
}

function parseDate(value: string): string | null {
  const match = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return null;
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

function spanValue(html: string, id: string): string | null {
  const escapedId = id.replace(/[.*+?^\x24{}()|[\]\\]/g, "\\$&");
  const match = html.match(
    new RegExp(`<span\\b[^>]*\\bid=["']${escapedId}["'][^>]*>([\\s\\S]*?)<\\/span>`, "i"),
  );
  return match ? cellText(match[1]) : null;
}

function parseNumber(value: string): number | null {
  const normalized = value.replace(/,/g, "").trim();
  if (!normalized || /^(?:---|—|-)$/u.test(normalized)) return null;
  const number = Number(normalized);
  return Number.isFinite(number) && number >= 0 ? number : null;
}

/**
 * Parse the server-rendered MSAMB GridView1 table.
 * The report is a public HTML page, not a documented machine-readable API.
 */
export function parseMsambDailyMarketPriceHtml(html: string): Omit<
  MsambMarketPriceSnapshot,
  "retrievedAt" | "cacheStatus" | "warning"
> {
  if (typeof html !== "string" || html.length === 0 || html.length > MAX_HTML_CHARACTERS) {
    throw new Error("MSAMB report HTML is empty or exceeds the size limit.");
  }

  const tableMatch = html.match(
    /<table\b(?=[^>]*\bid=["']GridView1["'])[^>]*>([\s\S]*?)<\/table>/i,
  );
  if (!tableMatch) {
    throw new Error("MSAMB daily report table was not found.");
  }

  const tableRows = [...tableMatch[1].matchAll(/<tr\b[^>]*>([\s\S]*?)<\/tr>/gi)];
  if (tableRows.length < 1) {
    throw new Error("MSAMB daily report table contains no rows.");
  }

  const records: MsambMarketPriceRecord[] = [];
  for (const row of tableRows.slice(1)) {
    const cells = [...row[1].matchAll(/<td\b[^>]*>([\s\S]*?)<\/td>/gi)].map((cell) =>
      cellText(cell[1]),
    );
    if (cells.length !== 9) continue;

    const reportDate = parseDate(cells[0]);
    const commodity = cells[1];
    const market = cells[2];
    const unit = cells[4];
    if (!reportDate || !commodity || !market || !unit) continue;

    records.push({
      reportDate,
      commodity,
      market,
      variety: cells[3] && !/^(?:---|—|-)$/u.test(cells[3]) ? cells[3] : null,
      unit,
      arrivals: parseNumber(cells[5]),
      minimumPrice: parseNumber(cells[6]),
      maximumPrice: parseNumber(cells[7]),
      averagePrice: parseNumber(cells[8]),
    });
    if (records.length > MAX_RECORDS) {
      throw new Error("MSAMB report contains more rows than the supported safety limit.");
    }
  }

  if (records.length === 0) {
    throw new Error("MSAMB report returned no parseable market-price rows.");
  }

  const recordDates = records.map((record) => record.reportDate).sort();
  return {
    source: "MSAMB",
    sourceLabel: "Maharashtra State Agricultural Marketing Board",
    sourceUrl: MSAMB_DAILY_REPORT_URL,
    statistic: "averagePrice",
    reportDateFrom: parseDate(spanValue(html, "Label2") ?? "") ?? recordDates[0],
    reportDateTo: parseDate(spanValue(html, "Label4") ?? "") ?? recordDates[recordDates.length - 1],
    latestRecordDate: recordDates[recordDates.length - 1],
    recordCount: records.length,
    records,
  };
}

export async function fetchMsambDailyMarketPriceSnapshot(): Promise<MsambMarketPriceSnapshot> {
  const now = Date.now();
  if (cachedSnapshot && now - cachedAt <= CACHE_TTL_MS) {
    return { ...cachedSnapshot, cacheStatus: "cached" };
  }

  try {
    const response = await fetch(MSAMB_DAILY_REPORT_URL, {
      method: "GET",
      headers: {
        Accept: "text/html,application/xhtml+xml",
        "User-Agent": "SENSOTECH-Market-Prices/1.0 (+https://sensotech.pages.dev)",
      },
      signal: AbortSignal.timeout(12_000),
      redirect: "error",
    });

    if (!response.ok) throw new Error(`MSAMB returned HTTP ${response.status}.`);
    const contentType = response.headers.get("content-type") ?? "";
    if (!contentType.toLowerCase().includes("text/html")) {
      throw new Error("MSAMB returned an unexpected content type.");
    }

    const html = await response.text();
    const parsed = parseMsambDailyMarketPriceHtml(html);
    const snapshot: MsambMarketPriceSnapshot = {
      ...parsed,
      retrievedAt: new Date().toISOString(),
      cacheStatus: "live",
      warning: null,
    };
    cachedSnapshot = snapshot;
    cachedAt = now;
    return snapshot;
  } catch (error) {
    if (cachedSnapshot && now - cachedAt <= STALE_CACHE_LIMIT_MS) {
      return {
        ...cachedSnapshot,
        cacheStatus: "stale",
        warning: "MSAMB could not be refreshed. Showing the last successfully retrieved report; check the report date before using these prices.",
      };
    }
    throw error;
  }
}
