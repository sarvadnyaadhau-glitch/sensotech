import assert from "node:assert/strict";
import test from "node:test";
import {
  buildEcostressSearchUrl,
  ECOSTRESS_LOOKBACK_DAYS,
  selectEcostressGranule,
} from "./satellite-ecostress.ts";

const geometry = {
  type: "Polygon",
  coordinates: [[
    [77.0, 20.7],
    [77.01, 20.7],
    [77.01, 20.71],
    [77.0, 20.71],
    [77.0, 20.7],
  ]],
};

test("builds a CMR search for the farm boundary and a 60-day lookback", () => {
  const url = new URL(buildEcostressSearchUrl(geometry, "2026-12-17"));
  assert.equal(url.origin, "https://cmr.earthdata.nasa.gov");
  assert.equal(url.pathname, "/search/granules.umm_json");
  assert.equal(url.searchParams.get("short_name"), "ECO_L2T_LSTE");
  assert.equal(url.searchParams.get("version"), "003");
  assert.equal(url.searchParams.get("bounding_box"), "77,20.7,77.01,20.71");
  assert.equal(url.searchParams.get("temporal"), "2026-10-18T00:00:00Z,2026-12-17T23:59:59Z");
  assert.equal(url.searchParams.get("browsable"), "true");
  assert.equal(url.searchParams.get("page_size"), "100");
  assert.equal(ECOSTRESS_LOOKBACK_DAYS, 60);
});

test("selects the newest matching ECOSTRESS granule and its browse preview", () => {
  const result = selectEcostressGranule({
    items: [
      {
        umm: {
          GranuleUR: "ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02",
          TemporalExtent: {
            RangeDateTime: {
              BeginningDateTime: "2026-02-15T10:32:05.000Z",
              EndingDateTime: "2026-02-15T10:32:05.000Z",
            },
          },
          RelatedUrls: [{
            Type: "GET RELATED VISUALIZATION",
            URL: "https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/ECO_L2T_LSTE.003/ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02/ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02.png",
          }],
        },
      },
      {
        umm: {
          GranuleUR: "ECOv003_L2T_LSTE_43166_017_09MZN_20260214T103205_02",
          TemporalExtent: {
            SingleDateTime: "2026-02-14T10:32:05.000Z",
          },
          RelatedUrls: [],
        },
      },
    ],
  });

  assert.ok(result);
  assert.equal(result.acquisitionDate, "2026-02-15");
  assert.equal(
    result.granuleId,
    "ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02",
  );
  assert.match(result.browseUrl, /lp-prod-public\/ECO_L2T_LSTE\.003/);
});

test("rejects malformed and unrelated CMR records", () => {
  assert.equal(selectEcostressGranule(null), null);
  assert.equal(selectEcostressGranule({ items: [] }), null);
  assert.equal(
    selectEcostressGranule({
      items: [{
        umm: {
          GranuleUR: "../../private",
          TemporalExtent: { SingleDateTime: "2026-02-15T10:32:05Z" },
          RelatedUrls: [],
        },
      }],
    }),
    null,
  );
});

test("does not accept a non-LP-DAAC browse URL", () => {
  const result = selectEcostressGranule({
    items: [{
      umm: {
        GranuleUR: "ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02",
        TemporalExtent: { SingleDateTime: "2026-02-15T10:32:05Z" },
        RelatedUrls: [{
          Type: "GET RELATED VISUALIZATION",
          URL: "https://attacker.example/private.png",
        }],
      },
    }],
  });
  assert.ok(result);
  assert.equal(
    result.browseUrl,
    "https://data.lpdaac.earthdatacloud.nasa.gov/lp-prod-public/ECO_L2T_LSTE.003/ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02/ECOv003_L2T_LSTE_43167_017_09MZN_20260215T103205_02.png",
  );
});
