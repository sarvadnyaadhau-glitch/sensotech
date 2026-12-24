import { SATELLITE_LAYER_IDS, type SatelliteLayer } from "./satellite-indices.ts";
import { SENTINEL1_LAYER_IDS, type Sentinel1Layer } from "./satellite-sar.ts";
import { NASA_GIBS_LAYERS } from "./satellite-nasa.ts";
import { NASA_HLS_LAYERS } from "./satellite-hls.ts";
import { ECOSTRESS_LAYER_ID } from "./satellite-ecostress.ts";
import { BHOONIDHI_COLLECTIONS } from "./satellite-bhoonidhi.ts";

export type SatelliteReportMode = "sentinel-2" | "sentinel-1" | "nasa-gibs" | "nasa-hls" | "bhoonidhi" | "ecostress";

export interface SatelliteReportLayer {
  id: string;
  label: string;
  mode: SatelliteReportMode;
  collection?: string;
  layerId?: string;
  source: string;
  resolution: string;
  meaning: string;
  limitation: string;
}

const SENTINEL2_MEANINGS: Record<SatelliteLayer, string> = {
  "true-color": "Natural red, green and blue surface appearance.",
  "false-color": "Near-infrared composite; vegetation is usually shown in red.",
  "swir-composite": "Short-wave infrared surface and canopy moisture-pattern composite.",
  "red-edge-composite": "Red-edge composite for broad canopy differences; source bands are 20 m.",
  ndvi: "Green vegetation greenness and cover proxy; not a direct health, nutrient or yield measurement.",
  gndvi: "Green-band vegetation greenness proxy with sensitivity to canopy chlorophyll differences.",
  ndre: "Red-edge vegetation and chlorophyll-sensitive proxy; source bands are 20 m.",
  ndre2: "Alternative red-edge index using Sentinel-2 band B06; source bands are 20 m.",
  ndre3: "Alternative red-edge index using Sentinel-2 band B07; source bands are 20 m.",
  evi: "Enhanced vegetation index that can complement NDVI in denser canopy.",
  evi2: "Two-band enhanced vegetation index; complementary canopy greenness signal.",
  savi: "Soil-adjusted vegetation signal, useful when soil is visible between plants.",
  osavi: "Optimized soil-adjusted vegetation signal for partially covered fields.",
  msavi: "Modified soil-adjusted vegetation signal for sparse or early crop cover.",
  reci: "Red-edge chlorophyll-sensitive canopy proxy; source bands are 20 m.",
  "ci-green": "Green chlorophyll-sensitive vegetation proxy; not a leaf chlorophyll test.",
  mtci: "Red-edge chlorophyll-sensitive ratio; source bands are 20 m.",
  mcari: "Chlorophyll-sensitive reflectance index affected by canopy and soil background; source bands are 20 m.",
  tcari: "Transformed chlorophyll-sensitive reflectance index; source bands are 20 m.",
  nirv: "Near-infrared vegetation signal multiplied by NDVI; not measured biomass or yield.",
  arvi: "Visible/near-infrared vegetation index designed to reduce some atmospheric effects.",
  vari: "Visible-band green cover signal; less robust than near-infrared indices.",
  sipi: "Exploratory pigment-sensitive spectral ratio; requires crop-specific validation.",
  dvi: "Near-infrared minus red reflectance difference; scale depends on illumination and surface conditions.",
  rvi: "Near-infrared to red reflectance ratio; can be sensitive to low red-band values.",
  ndmi: "Vegetation/canopy moisture proxy using NIR and SWIR; not root-zone soil moisture.",
  msi: "SWIR-to-NIR moisture-stress ratio; not a direct soil-water measurement.",
  ndwi: "Green-to-NIR open-water indicator; not crop water status.",
  mndwi: "Green-to-SWIR open-water indicator; not crop water status.",
  bsi: "Bare-soil exposure proxy; does not measure NPK, pH, EC or soil fertility.",
  ndbi: "Built-up/surface indicator; contextual layer, not a crop-health measure.",
  nbr: "Burn and vegetation-disturbance indicator; temporal comparison is more useful than one image.",
  nbr2: "SWIR disturbance and surface-moisture-change indicator.",
  ndsi: "Snow/surface index with limited everyday relevance to Maharashtra farms.",
};

const SENTINEL2_20M = new Set<SatelliteLayer>([
  "swir-composite",
  "red-edge-composite", "ndre", "ndre2", "ndre3", "reci", "mtci", "mcari",
  "tcari", "ndmi", "msi", "mndwi", "bsi", "ndbi", "nbr", "nbr2", "ndsi",
]);

const SENTINEL2_LABELS: Record<SatelliteLayer, string> = {
  "true-color": "True colour",
  "false-color": "False colour",
  "swir-composite": "SWIR composite",
  "red-edge-composite": "Red-edge composite",
  ndvi: "NDVI",
  gndvi: "GNDVI",
  ndre: "NDRE",
  ndre2: "NDRE-2",
  ndre3: "NDRE-3",
  evi: "EVI",
  evi2: "EVI-2",
  savi: "SAVI",
  osavi: "OSAVI",
  msavi: "MSAVI-2",
  reci: "RECI",
  "ci-green": "CI Green",
  mtci: "MTCI",
  mcari: "MCARI",
  tcari: "TCARI",
  nirv: "NIRv",
  arvi: "ARVI",
  vari: "VARI",
  sipi: "SIPI",
  dvi: "DVI",
  rvi: "RVI",
  ndmi: "NDMI",
  msi: "MSI",
  ndwi: "NDWI",
  mndwi: "MNDWI",
  bsi: "BSI",
  ndbi: "NDBI",
  nbr: "NBR",
  nbr2: "NBR-2",
  ndsi: "NDSI",
};

const SENTINEL1_DETAILS: Record<Sentinel1Layer, { label: string; meaning: string }> = {
  "vv-backscatter": {
    label: "VV backscatter",
    meaning: "VV radar return in dB; responds to surface roughness, geometry and vegetation structure.",
  },
  "vh-backscatter": {
    label: "VH backscatter",
    meaning: "VH cross-polarized radar return in dB; responds to vegetation structure and surface conditions.",
  },
  "vv-vh-composite": {
    label: "VV + VH composite",
    meaning: "Dual-polarization radar visualization combining VV, VH and their contrast.",
  },
  "vv-vh-ratio": {
    label: "VV / VH contrast",
    meaning: "VV-to-VH dB contrast; relative radar feature, not a direct moisture or nutrient reading.",
  },
};

export const SATELLITE_REPORT_LAYERS: SatelliteReportLayer[] = [
  ...SATELLITE_LAYER_IDS.map((id) => ({
    id,
    label: SENTINEL2_LABELS[id],
    mode: "sentinel-2" as const,
    source: "Copernicus Sentinel-2 L2A",
    resolution: SENTINEL2_20M.has(id) ? "20 m native source bands" : "10 m native source bands",
    meaning: SENTINEL2_MEANINGS[id],
    limitation: "Cloud/shadow masking is applied, but haze, mixed pixels and crop/soil background can remain. This is a spectral proxy, not a field diagnosis.",
  })),
  ...SENTINEL1_LAYER_IDS.map((id) => ({
    id,
    label: SENTINEL1_DETAILS[id].label,
    mode: "sentinel-1" as const,
    source: "Copernicus Sentinel-1 GRD",
    resolution: "10 m-class source; 640 px report preview",
    meaning: SENTINEL1_DETAILS[id].meaning,
    limitation: "Radar depends on crop structure, surface roughness, soil/wetness, geometry and acquisition conditions. It is not a direct soil-moisture or nutrient test.",
  })),
  ...NASA_GIBS_LAYERS.filter((layer) => layer.id !== "landsat-8-9-hls-l30" && layer.id !== "hls-s30").map((layer) => ({
    id: layer.id,
    label: layer.label,
    mode: "nasa-gibs" as const,
    source: "NASA GIBS",
    resolution: layer.resolution,
    meaning: layer.description,
    limitation: layer.limitation + " This is browse imagery, not calibrated farm-pixel analytics.",
  })),
  ...NASA_HLS_LAYERS.map((layer) => ({
    id: "nasa-hls-" + layer.id,
    label: layer.label,
    mode: "nasa-hls" as const,
    layerId: layer.id,
    source: "NASA HLS v2.0 · CMR-STAC + NASA GIBS",
    resolution: layer.resolution,
    meaning: layer.meaning,
    limitation: layer.limitation,
  })),
  ...BHOONIDHI_COLLECTIONS.map((layer) => ({
    id: "bhoonidhi-" + layer.id,
    label: layer.label,
    mode: "bhoonidhi" as const,
    collection: layer.id,
    source: "ISRO NRSC Bhoonidhi · " + layer.satellite,
    resolution: layer.resolution,
    meaning: layer.meaning,
    limitation: layer.limitation,
  })),
  {
    id: ECOSTRESS_LAYER_ID,
    label: "ECOSTRESS · ISS thermal LST",
    mode: "ecostress",
    source: "NASA ECOSTRESS · ISS thermal",
    resolution: "70 m",
    meaning: "Instantaneous land-surface skin-temperature browse view from an irregular ISS overpass.",
    limitation: "Browse PNG is not calibrated temperature analysis or air/leaf/root-zone temperature. Clouds and variable overpass time matter; never prescribe irrigation from this image alone.",
  },
];

export function getSatelliteReportLayerCatalog(): SatelliteReportLayer[] {
  return SATELLITE_REPORT_LAYERS.map((layer) => ({ ...layer }));
}
