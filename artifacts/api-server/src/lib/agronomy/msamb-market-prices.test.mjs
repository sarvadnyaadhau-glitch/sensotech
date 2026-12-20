import assert from "node:assert/strict";
import test from "node:test";
import { parseMsambDailyMarketPriceHtml } from "./msamb-market-prices.ts";

function report(rows, from = "19/12/2026", to = "20/12/2026") {
  return `
    <span id="Label2">${from}</span>
    <span id="Label4">${to}</span>
    <table id="GridView1">
      <tr><th>Date</th><th>Commodity</th><th>Market</th><th>Variety</th><th>Unit</th><th>Arrivals</th><th>Min</th><th>Max</th><th>Average</th></tr>
      ${rows}
    </table>`;
}

function row({ date = "19/12/2026", commodity = "कापूस", market = "अकोला", variety = "लोकल", unit = "क्विंटल", arrivals = "109", min = "9500", max = "9779", average = "9550" } = {}) {
  return `<tr class="DHTR_Grid_Row">
    <td><span>${date}</span></td><td>${commodity}</td><td>${market}</td><td>${variety}</td>
    <td>${unit}</td><td>${arrivals}</td><td>${min}</td><td>${max}</td><td>${average}</td>
  </tr>`;
}

test("parses the official MSAMB nine-column report row and Marathi values", () => {
  const result = parseMsambDailyMarketPriceHtml(report(row()));
  assert.equal(result.source, "MSAMB");
  assert.equal(result.statistic, "averagePrice");
  assert.equal(result.reportDateFrom, "2026-12-19");
  assert.equal(result.reportDateTo, "2026-12-20");
  assert.equal(result.latestRecordDate, "2026-12-19");
  assert.equal(result.recordCount, 1);
  assert.deepEqual(result.records[0], {
    reportDate: "2026-12-19",
    commodity: "कापूस",
    market: "अकोला",
    variety: "लोकल",
    unit: "क्विंटल",
    arrivals: 109,
    minimumPrice: 9500,
    maximumPrice: 9779,
    averagePrice: 9550,
  });
});

test("keeps missing arrivals and unreported variety as null instead of inventing zero", () => {
  const result = parseMsambDailyMarketPriceHtml(report(row({
    variety: "---",
    arrivals: "---",
    min: "1200",
    max: "1800",
    average: "1500",
  })));
  assert.equal(result.records[0].variety, null);
  assert.equal(result.records[0].arrivals, null);
  assert.equal(result.records[0].minimumPrice, 1200);
});

test("supports multiple rows, HTML entities and row-level dates", () => {
  const result = parseMsambDailyMarketPriceHtml(report(
    row({ commodity: "मका &amp; धान्य", market: "अमरावती", average: "2,675" }) +
    row({ commodity: "गहू", market: "नागपूर", date: "18/12/2026", average: "3,700" }),
  ));
  assert.equal(result.recordCount, 2);
  assert.equal(result.records[0].commodity, "मका & धान्य");
  assert.equal(result.records[0].averagePrice, 2675);
  assert.equal(result.latestRecordDate, "2026-12-19");
});

test("skips malformed rows and rejects an invalid report date when no rows remain", () => {
  assert.throws(
    () => parseMsambDailyMarketPriceHtml(report("<tr><td>bad row</td></tr>")),
    /no parseable market-price rows/i,
  );
  assert.throws(
    () => parseMsambDailyMarketPriceHtml(report(row({ date: "31/02/2026" }))),
    /no parseable market-price rows/i,
  );
});

test("requires the documented MSAMB GridView1 table and enforces a page size bound", () => {
  assert.throws(() => parseMsambDailyMarketPriceHtml("<html><table></table></html>"), /table was not found/i);
  assert.throws(() => parseMsambDailyMarketPriceHtml("x".repeat(3_000_001)), /size limit/i);
});
