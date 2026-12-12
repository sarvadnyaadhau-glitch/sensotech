export type SatelliteLayerPalette =
  | "vegetation"
  | "moisture"
  | "stress"
  | "water"
  | "soil"
  | "surface"
  | "burn"
  | "snow";

interface SatelliteIndexConfig {
  bands: string[];
  expression: string;
  min: number;
  max: number;
  palette: SatelliteLayerPalette;
  maskSnow?: boolean;
}

const PALETTES: Record<SatelliteLayerPalette, number[][]> = {
  vegetation: [[165, 25, 38], [232, 105, 45], [247, 218, 82], [132, 190, 80], [20, 112, 58]],
  moisture: [[142, 78, 40], [222, 190, 128], [128, 188, 170], [54, 145, 190], [20, 70, 145]],
  stress: [[20, 118, 70], [132, 188, 82], [245, 215, 82], [225, 112, 54], [156, 34, 42]],
  water: [[150, 92, 54], [226, 211, 156], [124, 188, 190], [48, 132, 190], [8, 54, 140]],
  soil: [[28, 94, 148], [122, 174, 174], [230, 218, 172], [178, 120, 62], [100, 55, 28]],
  surface: [[25, 78, 145], [98, 154, 188], [220, 220, 205], [206, 122, 108], [132, 44, 58]],
  burn: [[156, 34, 42], [225, 112, 54], [247, 218, 82], [132, 190, 80], [20, 112, 58]],
  snow: [[92, 64, 48], [174, 128, 82], [220, 218, 198], [185, 220, 235], [68, 132, 205]],
};

const INDEX_LAYER_IDS = [
  "ndvi", "gndvi", "ndre", "ndre2", "ndre3", "evi", "evi2", "savi",
  "osavi", "msavi", "reci", "ci-green", "mtci", "mcari", "tcari", "nirv",
  "arvi", "vari", "sipi", "dvi", "rvi", "ndmi", "msi", "ndwi", "mndwi",
  "bsi", "ndbi", "nbr", "nbr2", "ndsi",
] as const;

type SatelliteIndexId = (typeof INDEX_LAYER_IDS)[number];

const INDEX_CONFIGS: Record<SatelliteIndexId, SatelliteIndexConfig> = {
  ndvi: { bands: ["B04", "B08"], expression: "safeRatio(sample.B08 - sample.B04, sample.B08 + sample.B04)", min: -0.2, max: 0.9, palette: "vegetation" },
  gndvi: { bands: ["B03", "B08"], expression: "safeRatio(sample.B08 - sample.B03, sample.B08 + sample.B03)", min: -0.2, max: 0.9, palette: "vegetation" },
  ndre: { bands: ["B05", "B08"], expression: "safeRatio(sample.B08 - sample.B05, sample.B08 + sample.B05)", min: -0.2, max: 0.7, palette: "vegetation" },
  ndre2: { bands: ["B06", "B08"], expression: "safeRatio(sample.B08 - sample.B06, sample.B08 + sample.B06)", min: -0.2, max: 0.7, palette: "vegetation" },
  ndre3: { bands: ["B07", "B08"], expression: "safeRatio(sample.B08 - sample.B07, sample.B08 + sample.B07)", min: -0.2, max: 0.7, palette: "vegetation" },
  evi: { bands: ["B02", "B04", "B08"], expression: "safeRatio(2.5 * (sample.B08 - sample.B04), sample.B08 + 6 * sample.B04 - 7.5 * sample.B02 + 1)", min: -0.5, max: 1, palette: "vegetation" },
  evi2: { bands: ["B04", "B08"], expression: "safeRatio(2.5 * (sample.B08 - sample.B04), sample.B08 + 2.4 * sample.B04 + 1)", min: -0.5, max: 1, palette: "vegetation" },
  savi: { bands: ["B04", "B08"], expression: "1.5 * safeRatio(sample.B08 - sample.B04, sample.B08 + sample.B04 + 0.5)", min: -0.5, max: 1, palette: "vegetation" },
  osavi: { bands: ["B04", "B08"], expression: "1.16 * safeRatio(sample.B08 - sample.B04, sample.B08 + sample.B04 + 0.16)", min: -0.5, max: 1, palette: "vegetation" },
  msavi: { bands: ["B04", "B08"], expression: "0.5 * (2 * sample.B08 + 1 - Math.sqrt(Math.max(0, Math.pow(2 * sample.B08 + 1, 2) - 8 * (sample.B08 - sample.B04))))", min: -0.5, max: 1, palette: "vegetation" },
  reci: { bands: ["B05", "B08"], expression: "safeRatio(sample.B08, sample.B05) - 1", min: 0, max: 5, palette: "vegetation" },
  "ci-green": { bands: ["B03", "B08"], expression: "safeRatio(sample.B08, sample.B03) - 1", min: 0, max: 5, palette: "vegetation" },
  mtci: { bands: ["B04", "B05", "B06"], expression: "safeRatio(sample.B06 - sample.B05, sample.B05 - sample.B04)", min: -2, max: 5, palette: "vegetation" },
  mcari: { bands: ["B03", "B04", "B05"], expression: "((sample.B05 - sample.B04) - 0.2 * (sample.B05 - sample.B03)) * safeRatio(sample.B05, sample.B04)", min: -0.5, max: 1.5, palette: "vegetation" },
  tcari: { bands: ["B03", "B04", "B05"], expression: "3 * ((sample.B05 - sample.B04) - 0.2 * (sample.B05 - sample.B03)) * safeRatio(sample.B05, sample.B04)", min: -1, max: 3, palette: "vegetation" },
  nirv: { bands: ["B04", "B08"], expression: "safeRatio(sample.B08 - sample.B04, sample.B08 + sample.B04) * sample.B08", min: -0.1, max: 0.8, palette: "vegetation" },
  arvi: { bands: ["B02", "B04", "B08"], expression: "safeRatio(sample.B08 - (sample.B04 - (sample.B02 - sample.B04)), sample.B08 + (sample.B04 - (sample.B02 - sample.B04)))", min: -1, max: 1, palette: "vegetation" },
  vari: { bands: ["B02", "B03", "B04"], expression: "safeRatio(sample.B03 - sample.B04, sample.B03 + sample.B04 - sample.B02)", min: -1, max: 1, palette: "vegetation" },
  sipi: { bands: ["B02", "B04", "B08"], expression: "safeRatio(sample.B08 - sample.B02, sample.B08 - sample.B04)", min: 0, max: 2, palette: "vegetation" },
  dvi: { bands: ["B04", "B08"], expression: "sample.B08 - sample.B04", min: -0.2, max: 0.8, palette: "vegetation" },
  rvi: { bands: ["B04", "B08"], expression: "safeRatio(sample.B08, sample.B04)", min: 0, max: 8, palette: "vegetation" },
  ndmi: { bands: ["B08", "B11"], expression: "safeRatio(sample.B08 - sample.B11, sample.B08 + sample.B11)", min: -0.8, max: 0.8, palette: "moisture" },
  msi: { bands: ["B08", "B11"], expression: "safeRatio(sample.B11, sample.B08)", min: 0, max: 2.5, palette: "stress" },
  ndwi: { bands: ["B03", "B08"], expression: "safeRatio(sample.B03 - sample.B08, sample.B03 + sample.B08)", min: -0.8, max: 0.8, palette: "water" },
  mndwi: { bands: ["B03", "B11"], expression: "safeRatio(sample.B03 - sample.B11, sample.B03 + sample.B11)", min: -0.8, max: 0.8, palette: "water" },
  bsi: { bands: ["B02", "B04", "B08", "B11"], expression: "safeRatio((sample.B11 + sample.B04) - (sample.B08 + sample.B02), (sample.B11 + sample.B04) + (sample.B08 + sample.B02))", min: -0.8, max: 0.8, palette: "soil" },
  ndbi: { bands: ["B08", "B11"], expression: "safeRatio(sample.B11 - sample.B08, sample.B11 + sample.B08)", min: -0.8, max: 0.8, palette: "surface" },
  nbr: { bands: ["B08", "B12"], expression: "safeRatio(sample.B08 - sample.B12, sample.B08 + sample.B12)", min: -0.8, max: 0.8, palette: "burn" },
  nbr2: { bands: ["B11", "B12"], expression: "safeRatio(sample.B11 - sample.B12, sample.B11 + sample.B12)", min: -0.8, max: 0.8, palette: "burn" },
  ndsi: { bands: ["B03", "B11"], expression: "safeRatio(sample.B03 - sample.B11, sample.B03 + sample.B11)", min: -0.8, max: 0.8, palette: "snow", maskSnow: false },
};

export const SATELLITE_LAYER_IDS = [
  "true-color",
  "false-color",
  "swir-composite",
  "red-edge-composite",
  ...INDEX_LAYER_IDS,
] as const;

export type SatelliteLayer = (typeof SATELLITE_LAYER_IDS)[number];

const VALID_LAYER_IDS = new Set<string>(SATELLITE_LAYER_IDS);

export function isSatelliteLayer(value: unknown): value is SatelliteLayer {
  return typeof value === "string" && VALID_LAYER_IDS.has(value);
}

function buildCompositeEvalscript(
  layer: "true-color" | "false-color" | "swir-composite" | "red-edge-composite",
): string {
  const definitions = {
    "true-color": { bands: ["B04", "B03", "B02", "SCL"], rgb: "2.5 * sample.B04, 2.5 * sample.B03, 2.5 * sample.B02" },
    "false-color": { bands: ["B08", "B04", "B03", "SCL"], rgb: "2.5 * sample.B08, 2.5 * sample.B04, 2.5 * sample.B03" },
    "swir-composite": { bands: ["B12", "B8A", "B04", "SCL"], rgb: "3 * sample.B12, 3 * sample.B8A, 2.5 * sample.B04" },
    "red-edge-composite": { bands: ["B07", "B06", "B05", "SCL"], rgb: "2.5 * sample.B07, 2.5 * sample.B06, 2.5 * sample.B05" },
  }[layer];

  return [
    "//VERSION=3",
    "function setup() {",
    "  return {",
    "    input: " + JSON.stringify(definitions.bands) + ",",
    '    output: { bands: 4, sampleType: "AUTO" }',
    "  };",
    "}",
    "function evaluatePixel(sample) {",
    "  var scl = sample.SCL;",
    "  if (scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10 || scl === 11) return [0, 0, 0, 0];",
    "  return [" + definitions.rgb + ", 1];",
    "}",
  ].join("\n");
}

export function getSatelliteEvalscript(layer: SatelliteLayer): string {
  if (layer === "true-color" || layer === "false-color" || layer === "swir-composite" || layer === "red-edge-composite") {
    return buildCompositeEvalscript(layer);
  }

  const config = INDEX_CONFIGS[layer];
  if (!config) throw new Error("Unsupported satellite layer.");

  const bands = [...config.bands, "SCL"];
  const cloudMask = config.maskSnow === false
    ? "scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10"
    : "scl === 0 || scl === 1 || scl === 3 || scl === 8 || scl === 9 || scl === 10 || scl === 11";
  const palette = JSON.stringify(PALETTES[config.palette]);

  return [
    "//VERSION=3",
    "function setup() {",
    "  return {",
    "    input: " + JSON.stringify(bands) + ",",
    '    output: { bands: 4, sampleType: "UINT8" }',
    "  };",
    "}",
    "function safeRatio(numerator, denominator) {",
    "  return Math.abs(denominator) < 0.000001 ? NaN : numerator / denominator;",
    "}",
    "function colorRamp(t) {",
    "  var stops = " + palette + ";",
    "  var position = t * (stops.length - 1);",
    "  var lower = Math.floor(position);",
    "  var upper = Math.min(stops.length - 1, lower + 1);",
    "  var blend = position - lower;",
    "  return [",
    "    Math.round(stops[lower][0] + (stops[upper][0] - stops[lower][0]) * blend),",
    "    Math.round(stops[lower][1] + (stops[upper][1] - stops[lower][1]) * blend),",
    "    Math.round(stops[lower][2] + (stops[upper][2] - stops[lower][2]) * blend),",
    "    255",
    "  ];",
    "}",
    "function evaluatePixel(sample) {",
    "  var scl = sample.SCL;",
    "  if (" + cloudMask + ") return [0, 0, 0, 0];",
    "  var value = " + config.expression + ";",
    "  if (!isFinite(value)) return [0, 0, 0, 0];",
    "  var t = Math.max(0, Math.min(1, (value - " + config.min + ") / (" + config.max + " - " + config.min + ")));",
    "  return colorRamp(t);",
    "}",
  ].join("\n");
}
