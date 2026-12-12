export const SENTINEL1_LAYER_IDS = [
  "vv-backscatter",
  "vh-backscatter",
  "vv-vh-composite",
  "vv-vh-ratio",
] as const;

export type Sentinel1Layer = (typeof SENTINEL1_LAYER_IDS)[number];

const PALETTES: Record<Sentinel1Layer, number[][]> = {
  "vv-backscatter": [
    [18, 36, 82],
    [36, 105, 153],
    [74, 167, 142],
    [212, 204, 105],
    [244, 244, 220],
  ],
  "vh-backscatter": [
    [30, 25, 88],
    [57, 91, 160],
    [67, 160, 176],
    [149, 205, 143],
    [246, 235, 161],
  ],
  "vv-vh-composite": [
    [25, 35, 90],
    [58, 112, 150],
    [95, 174, 127],
    [211, 207, 116],
    [244, 244, 220],
  ],
  "vv-vh-ratio": [
    [34, 83, 145],
    [88, 156, 177],
    [180, 204, 133],
    [241, 185, 84],
    [185, 63, 58],
  ],
};

export function isSentinel1Layer(value: unknown): value is Sentinel1Layer {
  return (
    typeof value === "string" &&
    (SENTINEL1_LAYER_IDS as readonly string[]).includes(value)
  );
}

export function getSentinel1Evalscript(layer: Sentinel1Layer): string {
  if (!isSentinel1Layer(layer)) {
    throw new Error("Unsupported Sentinel-1 layer.");
  }

  const palette = JSON.stringify(PALETTES[layer]);
  const pixelExpression =
    layer === "vv-backscatter"
      ? "return colorRamp(toUnit(toDb(sample.VV), -25, 0), stops);"
      : layer === "vh-backscatter"
        ? "return colorRamp(toUnit(toDb(sample.VH), -32, -5), stops);"
        : layer === "vv-vh-ratio"
          ? "return colorRamp(toUnit(toDb(sample.VV) - toDb(sample.VH), 0, 15), stops);"
          : [
              "var vv = toUnit(toDb(sample.VV), -25, 0);",
              "var vh = toUnit(toDb(sample.VH), -32, -5);",
              "var ratio = toUnit(toDb(sample.VV) - toDb(sample.VH), 0, 15);",
              "return [Math.round(vv * 255), Math.round(vh * 255), Math.round(ratio * 255), 255];",
            ].join("\n  ");

  return [
    "//VERSION=3",
    "function setup() {",
    "  return {",
    '    input: ["VV", "VH", "dataMask"],',
    '    output: { bands: 4, sampleType: "UINT8" }',
    "  };",
    "}",
    "function toDb(value) {",
    "  return value > 0 ? 10 * Math.log(value) / Math.LN10 : -40;",
    "}",
    "function toUnit(value, min, max) {",
    "  return Math.max(0, Math.min(1, (value - min) / (max - min)));",
    "}",
    "function colorRamp(t, stops) {",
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
    "  if (!sample || sample.dataMask === 0) return [0, 0, 0, 0];",
    "  var stops = " + palette + ";",
    "  " + pixelExpression,
    "}",
  ].join("\n");
}
