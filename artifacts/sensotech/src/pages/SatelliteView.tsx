import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ClipboardList,
  CloudSun,
  Droplets,
  ThermometerSun,
  Wind,
  Download,
  ExternalLink,
  FileJson,
  Image as ImageIcon,
  Leaf,
  MapPin,
  MessageCircle,
  RefreshCw,
  Send,
  Sparkles,
  Satellite,
  Trash2,
  Upload,
} from "lucide-react";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";
import ModisInsights from "@/components/ModisInsights";
import { apiFetch } from "@/lib/api-url";
import { formatWeatherNumber, getOpenMeteoForecastForCoordinates, type OpenMeteoForecast } from "@/lib/open-meteo";
import { type Language } from "@/lib/translations";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

const BOUNDARY_CLEAR_COPY: Record<Language, {
  title: string;
  description: string;
  cancel: string;
  confirm: string;
  triggerLabel: string;
}> = {
  en: {
    title: "Remove saved farm boundary?",
    triggerLabel: "Clear saved farm boundary",
    description: "This removes this farm's saved satellite boundary from your account. You will need to upload or draw and save it again before generating satellite imagery. Your farm and sensor records will not be deleted.",
    cancel: "Cancel",
    confirm: "Remove boundary",
  },
  hi: {
    title: "खेत की सेव की गई सीमा हटाएँ?",
    triggerLabel: "सेव की गई खेत की सीमा हटाएँ",
    description: "इससे इस खेत की सेव की गई सैटेलाइट सीमा आपके खाते से हट जाएगी। सैटेलाइट इमेजरी बनाने से पहले आपको इसे फिर से अपलोड या बनाकर सेव करना होगा। आपका खेत और सेंसर रिकॉर्ड नहीं हटेंगे।",
    cancel: "रद्द करें",
    confirm: "सीमा हटाएँ",
  },
  mr: {
    title: "जतन केलेली शेताची सीमा काढायची?",
    triggerLabel: "जतन केलेली शेताची सीमा काढा",
    description: "यामुळे या शेताची जतन केलेली satellite सीमा तुमच्या खात्यातून काढली जाईल. Satellite imagery तयार करण्यापूर्वी ती पुन्हा upload करून किंवा रेखाटून save करावी लागेल. तुमचे शेत आणि sensor records हटवले जाणार नाहीत.",
    cancel: "रद्द करा",
    confirm: "सीमा काढा",
  },
};

type Position = [number, number];
type SatelliteGeometry =
  | { type: "Polygon"; coordinates: Position[][] }
  | { type: "MultiPolygon"; coordinates: Position[][][] };
const SATELLITE_LAYERS = [
  { id: "true-color", label: "True colour", description: "Natural RGB", group: "Visual composites", note: "Natural-looking red, green and blue satellite image for visual inspection." },
  { id: "false-color", label: "False colour", description: "Vegetation in red", group: "Visual composites", note: "Near-infrared composite. Healthy vegetation is usually shown in red; this is not a natural-colour photograph." },
  { id: "swir-composite", label: "SWIR composite", description: "Surface and moisture patterns", group: "Visual composites", note: "Short-wave infrared composite for broad surface, vegetation-moisture and disturbance patterns. It is not a direct soil-moisture measurement." },
  { id: "red-edge-composite", label: "Red-edge composite", description: "Crop canopy patterns", group: "Visual composites", note: "Red-edge bands help reveal canopy and vegetation differences. These source bands have 20 m native resolution." },

  { id: "ndvi", label: "NDVI", description: "Vegetation greenness", group: "Crop & vegetation", note: "Normalized Difference Vegetation Index: a broad indicator of green vegetation density and condition, not a direct diagnosis of nutrients, disease or yield." },
  { id: "gndvi", label: "GNDVI", description: "Green-band vegetation index", group: "Crop & vegetation", note: "Uses the green band instead of red and can provide a complementary canopy-greenness / chlorophyll-sensitive signal." },
  { id: "ndre", label: "NDRE", description: "Red-edge vegetation index", group: "Crop & vegetation", note: "Red-edge index useful as a complementary canopy and chlorophyll-sensitive indicator, particularly in denser or more mature crops. Native red-edge resolution is 20 m." },
  { id: "ndre2", label: "NDRE-2", description: "Red-edge band 6 variant", group: "Crop & vegetation", note: "Alternative NDRE using Sentinel-2 band B06. Compare it with NDRE and field observations; native source resolution is 20 m." },
  { id: "ndre3", label: "NDRE-3", description: "Red-edge band 7 variant", group: "Crop & vegetation", note: "Alternative NDRE using Sentinel-2 band B07. It offers a different red-edge response; native source resolution is 20 m." },
  { id: "evi", label: "EVI", description: "Enhanced vegetation index", group: "Crop & vegetation", note: "Enhanced Vegetation Index uses blue, red and near-infrared reflectance and can be useful where dense canopy makes NDVI less sensitive." },
  { id: "evi2", label: "EVI-2", description: "Two-band EVI", group: "Crop & vegetation", note: "Two-band Enhanced Vegetation Index variant that does not require the blue band." },
  { id: "savi", label: "SAVI", description: "Soil-adjusted vegetation", group: "Crop & vegetation", note: "Soil-Adjusted Vegetation Index reduces background-soil influence, especially where crop cover is sparse." },
  { id: "osavi", label: "OSAVI", description: "Optimized soil adjustment", group: "Crop & vegetation", note: "Optimized Soil-Adjusted Vegetation Index is designed to reduce soil-brightness effects in partially covered fields." },
  { id: "msavi", label: "MSAVI-2", description: "Modified soil adjustment", group: "Crop & vegetation", note: "Modified SAVI can be useful during early growth or where much of the soil remains exposed." },
  { id: "reci", label: "RECI", description: "Red-edge chlorophyll proxy", group: "Crop & vegetation", note: "Red-Edge Chlorophyll Index is sensitive to canopy chlorophyll differences; it is not a laboratory chlorophyll measurement." },
  { id: "ci-green", label: "CI Green", description: "Green chlorophyll proxy", group: "Crop & vegetation", note: "Green Chlorophyll Index provides a chlorophyll-sensitive vegetation signal, best interpreted alongside crop stage and field observations." },
  { id: "mtci", label: "MTCI", description: "Red-edge chlorophyll index", group: "Crop & vegetation", note: "MERIS Terrestrial Chlorophyll Index-style red-edge ratio. Sentinel-2 red-edge bands are natively 20 m and the result is a proxy, not a measured chlorophyll concentration." },
  { id: "mcari", label: "MCARI", description: "Chlorophyll-sensitive index", group: "Crop & vegetation", note: "Modified Chlorophyll Absorption in Reflectance Index is sensitive to leaf-pigment and canopy differences; interpretation depends on crop and canopy structure." },
  { id: "tcari", label: "TCARI", description: "Transformed chlorophyll index", group: "Crop & vegetation", note: "Transformed Chlorophyll Absorption in Reflectance Index is a spectral indicator, not a direct leaf test. Use with crop-specific calibration." },
  { id: "nirv", label: "NIRv", description: "Near-infrared vegetation signal", group: "Crop & vegetation", note: "NDVI multiplied by near-infrared reflectance; a canopy/productivity-related proxy, not a measured biomass or yield value." },
  { id: "arvi", label: "ARVI", description: "Atmosphere-resistant vegetation", group: "Crop & vegetation", note: "Atmospherically Resistant Vegetation Index uses the blue band to reduce some atmospheric effects; clouds and haze can still affect imagery." },
  { id: "vari", label: "VARI", description: "Visible-band vegetation", group: "Crop & vegetation", note: "Visible Atmospherically Resistant Index uses RGB bands and can help show relative green cover; it is less robust than NIR-based indices." },
  { id: "sipi", label: "SIPI", description: "Pigment-sensitive ratio", group: "Crop & vegetation", note: "Structure Insensitive Pigment Index is an exploratory pigment-related spectral ratio. Do not interpret it as a direct plant-health score without local calibration." },
  { id: "dvi", label: "DVI", description: "Difference vegetation index", group: "Crop & vegetation", note: "Difference Vegetation Index is the near-infrared minus red reflectance. Its scale is affected by illumination and reflectance conditions." },
  { id: "rvi", label: "RVI", description: "Ratio vegetation index", group: "Crop & vegetation", note: "Ratio Vegetation Index is the near-infrared / red ratio. It can complement NDVI but is sensitive to low red-band values." },

  { id: "ndmi", label: "NDMI", description: "Canopy moisture proxy", group: "Moisture & water", note: "Normalized Difference Moisture Index responds to vegetation water content using NIR and SWIR. It does not measure water in the soil." },
  { id: "msi", label: "MSI", description: "Moisture stress ratio", group: "Moisture & water", note: "Moisture Stress Index is SWIR / NIR; higher values can indicate lower canopy water content or greater moisture stress. It is not a soil-moisture sensor." },
  { id: "ndwi", label: "NDWI", description: "Open-water indicator", group: "Moisture & water", note: "Green–NIR Normalized Difference Water Index is mainly used to highlight open water and water boundaries, not crop water status." },
  { id: "mndwi", label: "MNDWI", description: "Modified water index", group: "Moisture & water", note: "Modified NDWI uses green and SWIR to emphasize open water and suppress some built-up / soil background." },

  { id: "bsi", label: "BSI", description: "Bare-soil exposure", group: "Surface & environment", note: "Bare Soil Index highlights exposed soil and low-vegetation surfaces. It does not reveal NPK, pH, salinity or soil fertility." },
  { id: "ndbi", label: "NDBI", description: "Built-up surface indicator", group: "Surface & environment", note: "Normalized Difference Built-up Index is primarily an urban / built-surface indicator and is included as contextual mapping, not a crop-health metric." },
  { id: "nbr", label: "NBR", description: "Burn / disturbance indicator", group: "Surface & environment", note: "Normalized Burn Ratio is commonly used for burn and vegetation-disturbance mapping. Changes over time are more informative than a single image." },
  { id: "nbr2", label: "NBR-2", description: "SWIR disturbance index", group: "Surface & environment", note: "NBR2 uses two SWIR bands and can help examine burn-related and surface-moisture changes." },
  { id: "ndsi", label: "NDSI", description: "Snow / surface index", group: "Surface & environment", note: "Normalized Difference Snow Index is mainly designed for snow mapping. It is included for completeness but has limited everyday relevance to farms in Maharashtra." },
] as const;

type SatelliteLayer = (typeof SATELLITE_LAYERS)[number]["id"];

const SATELLITE_LAYER_GROUPS = [
  { title: "Visual composites", layers: SATELLITE_LAYERS.filter((item) => item.group === "Visual composites") },
  { title: "Crop & vegetation", layers: SATELLITE_LAYERS.filter((item) => item.group === "Crop & vegetation") },
  { title: "Moisture & water", layers: SATELLITE_LAYERS.filter((item) => item.group === "Moisture & water") },
  { title: "Surface & environment", layers: SATELLITE_LAYERS.filter((item) => item.group === "Surface & environment") },
] as const;

const SENTINEL1_LAYERS = [
  { id: "vv-backscatter", label: "VV backscatter", description: "Radar return · VV polarization", note: "VV gamma-nought terrain-corrected radar backscatter in dB. It responds to surface roughness, geometry and vegetation structure; it is not a direct soil-moisture or nutrient measurement." },
  { id: "vh-backscatter", label: "VH backscatter", description: "Radar return · VH polarization", note: "VH cross-polarized backscatter in dB. It can help compare vegetation structure and canopy changes, but depends on crop, biomass, incidence angle and field conditions." },
  { id: "vv-vh-composite", label: "VV + VH composite", description: "Dual-polarization radar view", note: "RGB visualization combining VV, VH and their dB difference. Use it to inspect relative radar-response patterns, not as a direct crop-health score." },
  { id: "vv-vh-ratio", label: "VV / VH ratio", description: "Polarization contrast", note: "The dB difference between VV and VH backscatter. It is a relative radar feature affected by crop structure, soil roughness, moisture, geometry and acquisition conditions." },
] as const;

type Sentinel1Layer = (typeof SENTINEL1_LAYERS)[number]["id"];

const NASA_OPEN_LAYERS = [
  { id: "modis-terra-true-color", label: "MODIS Terra · True colour", description: "250 m · Daily regional context", note: "NASA GIBS browse imagery. A 250 m pixel covers 6.25 hectares; small farms may occupy only part of one pixel. Do not use this for field-level diagnosis." },
  { id: "modis-aqua-true-color", label: "MODIS Aqua · True colour", description: "250 m · Daily regional context", note: "NASA GIBS browse imagery. A 250 m pixel covers 6.25 hectares; small farms may occupy only part of one pixel. Do not use this for field-level diagnosis." },
  { id: "viirs-snpp-true-color", label: "VIIRS SNPP · True colour", description: "375 m · Daily regional context", note: "Coarse regional browse imagery; it cannot resolve individual small farms or diagnose crop stress within a field." },
  { id: "landsat-8-9-hls-l30", label: "Landsat 8/9 · HLS L30", description: "30 m · Harmonized surface reflectance", note: "NASA HLS L30 is a 30 m harmonized surface-reflectance product derived from Landsat 8/9. A 30 m pixel covers 900 m², so a one-acre field contains only about 4–5 pixels. Use for broad field patterns, not plant-level diagnosis or exact fertilizer decisions." },
  { id: "ecostress-iss-thermal", label: "ECOSTRESS · ISS thermal LST", description: "70 m · Instantaneous surface temperature", note: "NASA ECOSTRESS measures instantaneous land-surface (skin) temperature from the International Space Station at 70 m. Overpass times and coverage are irregular, and thermal infrared cannot see through clouds. This is a tile-level public browse PNG preview, not calibrated pixel-value analysis or air/leaf temperature. The latest matching observation within 60 days of the selected date is used." },
  { id: "modis-terra-ndvi-8day", label: "MODIS Terra · NDVI (8-day)", description: "250 m · Regional vegetation trend", note: "This 8-day NDVI product is regional context. A 250 m pixel covers 6.25 hectares and is too coarse to diagnose most small farms individually." },
  { id: "modis-terra-land-surface-temp", label: "MODIS Terra · Daytime surface temperature", description: "1 km · Regional heat pattern", note: "A 1 km pixel covers 100 hectares. This is regional land-surface heat context, not crop-leaf temperature or farm soil temperature." },
  { id: "gpm-imerg-rainfall-rate", label: "GPM IMERG · Rainfall rate", description: "0.1° (~10–11 km) · 30-minute rainfall estimate", note: "NASA GPM IMERG estimates rainfall rate over regional grid cells. It is not a field rain gauge and should be used with Open-Meteo and local observations, not as a farm-internal rainfall map." },
  { id: "smap-day-soil-moisture", label: "SMAP · Day surface moisture", description: "9 km · Surface layer (~0–5 cm)", note: "Regional surface soil-moisture context only. A 9 km pixel covers about 81 km²; it cannot show water stress inside an individual farm or root-zone moisture." },
  { id: "smap-night-soil-moisture", label: "SMAP · Night surface moisture", description: "9 km · Surface layer (~0–5 cm)", note: "Regional surface soil-moisture context only. A 9 km pixel covers about 81 km²; it cannot show water stress inside an individual farm or root-zone moisture." },
] as const;
type NasaOpenLayer = (typeof NASA_OPEN_LAYERS)[number]["id"];

interface SatelliteAIMessage {
  role: "user" | "assistant";
  content: string;
}

interface SatelliteReportImage {
  id: string;
  label: string;
  source: string;
  resolution: string;
  meaning: string;
  limitation: string;
  observation: string;
  mimeType: "image/png" | "image/jpeg";
  data: string;
  bounds: [number, number, number, number] | null;
}

const SATELLITE_AI_COPY: Record<
  Language,
  {
    title: string;
    subtitle: string;
    createReport: string;
    creatingReport: string;
    reportTitle: string;
    downloadReport: string;
    inputPlaceholder: string;
    send: string;
    thinking: string;
    saveBoundary: string;
    prompts: string[];
    reportPrompt: string;
    reportReady: string;
  }
> = {
  en: {
    title: "Ask SENSOTECH Satellite AI",
    subtitle: "Create a combined report from all available satellite layers. Follow-up answers use the saved multi-layer analysis.",
    createReport: "Create field report",
    creatingReport: "Creating report…",
    reportTitle: "Satellite field report",
    downloadReport: "Download report",
    inputPlaceholder: "Ask about your field…",
    send: "Ask AI",
    thinking: "Analysing all satellite layers…",
    saveBoundary: "Save this farm boundary to unlock Satellite AI.",
    prompts: [
      "Does any area show weaker crop growth?",
      "Could this field be under water stress?",
      "Can this image confirm pest or disease?",
      "What should I check on the farm next?"
    ],
    reportPrompt: "Analyse every available Sentinel-2, Sentinel-1, NASA GIBS (including GPM rainfall and SMAP regional context), ECOSTRESS, and ISRO NISAR/Resourcesat scene preview when Bhoonidhi is connected. Focus on crop-health changes, field scouting hotspots, possible water-stress/waterlogging zones, and practical farmer actions. Give a 10-day pest-risk outlook only when verified local pest observations, crop stage, forecast weather and a validated pest model are present; otherwise clearly state that a reliable forecast is not yet supported.",
    reportReady: "Combined report generated from all satellite layers that returned usable images."
  },
  hi: {
    title: "SENSOTECH Satellite AI se poochhein",
    subtitle: "Sabhi available satellite layers se combined report banayein. Iske baad ke jawab isi multi-layer analysis par based honge.",
    createReport: "Field report banayein",
    creatingReport: "Report ban rahi hai…",
    reportTitle: "Satellite field report",
    downloadReport: "Report download karein",
    inputPlaceholder: "Apne khet ke baare mein poochhein…",
    send: "AI se poochhein",
    thinking: "Sabhi satellite layers analyse ho rahi hain…",
    saveBoundary: "Satellite AI use karne ke liye pehle farm boundary save karein.",
    prompts: [
      "Khet ke kis hissa mein fasal ki growth kam dikh rahi hai?",
      "Kya fasal mein paani ki kami ke sanket hain?",
      "Kya is image se pest ya disease confirm ho sakta hai?",
      "Ab khet mein mujhe kya check karna chahiye?"
    ],
    reportPrompt: "Saved farm ki sabhi available Sentinel-2, Sentinel-1, NASA GIBS (GPM rainfall aur SMAP regional context), ECOSTRESS aur Bhoonidhi connected hone par ISRO NISAR/Resourcesat/EOS-04 scenes analyse karein. EOS-04 ka 500 m surface-moisture product sirf regional context hai, small farm ke andar irrigation zones nahi. Crop-health changes, field scouting hotspots, possible water-stress/waterlogging zones aur farmer ke practical actions par focus karein. Agle 10 din ka pest-risk outlook tabhi dein jab verified local pest observations, crop stage, weather forecast aur validated pest model available hon; warna clearly batayein ki reliable forecast abhi supported nahi hai.",
    reportReady: "Jitni satellite layers ki usable images mili, un sabka combined report ban gaya hai."
  },
  mr: {
    title: "SENSOTECH Satellite AI ला विचारा",
    subtitle: "उपलब्ध सर्व satellite layers मधून एकत्रित अहवाल तयार करा. पुढील उत्तरे याच बहुस्तरीय विश्लेषणावर आधारित असतील.",
    createReport: "शेताचा अहवाल तयार करा",
    creatingReport: "अहवाल तयार होत आहे…",
    reportTitle: "Satellite शेत अहवाल",
    downloadReport: "अहवाल डाउनलोड करा",
    inputPlaceholder: "तुमच्या शेताबद्दल विचारा…",
    send: "AI ला विचारा",
    thinking: "सर्व satellite layers चे विश्लेषण सुरू आहे…",
    saveBoundary: "Satellite AI वापरण्यासाठी आधी शेताची सीमा सेव्ह करा.",
    prompts: [
      "शेताच्या कोणत्या भागात पिकांची वाढ कमी दिसते?",
      "पिकांमध्ये पाण्याच्या कमतरतेची चिन्हे आहेत का?",
      "या प्रतिमेतून कीड किंवा रोग निश्चित होतो का?",
      "आता शेतात काय तपासावे?"
    ],
    reportPrompt: "या शेतासाठी उपलब्ध Sentinel-2, Sentinel-1, NASA GIBS (GPM पावसाचा अंदाज आणि SMAP प्रादेशिक माती-ओलावा संदर्भ), ECOSTRESS आणि Bhoonidhi जोडलेले असल्यास ISRO NISAR/Resourcesat/EOS-04 प्रतिमा तपासा. EOS-04 चे 500 मीटर पृष्ठभाग-माती-ओलावा उत्पादन केवळ प्रादेशिक संदर्भ आहे; लहान शेतातील सिंचन क्षेत्र दाखवत नाही. पिकांच्या स्थितीतील बदल, तपासणीची ठिकाणे, संभाव्य पाणी-ताण/पाणी साचण्याचे भाग आणि शेतकऱ्यांसाठी व्यावहारिक कृती यांवर लक्ष द्या. पुढील १० दिवसांचा कीड-धोका फक्त पडताळलेली स्थानिक कीड निरीक्षणे, पिकाची अवस्था, हवामान अंदाज आणि प्रमाणित कीड-मॉडेल उपलब्ध असल्यासच द्या; अन्यथा विश्वासार्ह अंदाजासाठी माहिती अपुरी असल्याचे स्पष्ट सांगा.",
    reportReady: "उपलब्ध satellite layers च्या सर्व वापरण्यायोग्य प्रतिमांचा एकत्रित अहवाल तयार झाला."
  }
};
type ProviderStatus = "checking" | "connected" | "needs-credentials" | "unavailable";

interface SatelliteViewProps {
  currentFarmName: string;
  farmId: string;
  lang: Language;
  onBack: () => void;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

interface SavedBoundaryResponse {
  boundary?: {
    geometry?: unknown;
    updatedAt?: string;
  } | null;
}

const MAX_BOUNDARY_POINTS = 200;

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  })[character] ?? character);
}

function localDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function isValidPosition(value: unknown): value is number[] {
  if (!Array.isArray(value) || value.length < 2) return false;
  const longitude = value[0];
  const latitude = value[1];
  return (
    typeof longitude === "number" &&
    Number.isFinite(longitude) &&
    longitude >= -180 &&
    longitude <= 180 &&
    typeof latitude === "number" &&
    Number.isFinite(latitude) &&
    latitude >= -90 &&
    latitude <= 90
  );
}

function normalizeRing(value: unknown): Position[] | null {
  if (!Array.isArray(value) || value.length < 3 || !value.every(isValidPosition)) {
    return null;
  }

  const points: Position[] = value.map((point) => [
    Math.round(point[0] * 1_000_000) / 1_000_000,
    Math.round(point[1] * 1_000_000) / 1_000_000,
  ]);
  const first = points[0];
  const last = points[points.length - 1];

  if (first[0] !== last[0] || first[1] !== last[1]) {
    points.push([first[0], first[1]]);
  }

  const unique = new Set(points.slice(0, -1).map((point) => point.join(",")));
  return unique.size >= 3 ? points : null;
}

function geometryPointCount(geometry: SatelliteGeometry): number {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  return polygons.reduce(
    (total, polygon) =>
      total + polygon.reduce((ringTotal, ring) => ringTotal + Math.max(0, ring.length - 1), 0),
    0,
  );
}

function hasLocalFarmExtent(geometry: SatelliteGeometry): boolean {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const points = polygons.flat(2);
  const longitudes = points.map((point) => point[0]);
  const latitudes = points.map((point) => point[1]);
  return (
    Math.max(...longitudes) - Math.min(...longitudes) <= 0.25 &&
    Math.max(...latitudes) - Math.min(...latitudes) <= 0.25
  );
}

function normalizeGeometry(value: unknown): SatelliteGeometry | null {
  if (!value || typeof value !== "object") return null;
  const root = value as Record<string, unknown>;

  if (root.type === "Feature") {
    return normalizeGeometry(root.geometry);
  }

  if (root.type === "FeatureCollection" && Array.isArray(root.features)) {
    const geometries = root.features
      .filter((item) => item && typeof item === "object")
      .map((item) => normalizeGeometry((item as Record<string, unknown>).geometry))
      .filter((item): item is SatelliteGeometry => item !== null);
    if (geometries.length === 0) return null;

    const polygons = geometries.flatMap((item) =>
      item.type === "Polygon" ? [item.coordinates] : item.coordinates,
    );
    const merged: SatelliteGeometry =
      polygons.length === 1
        ? { type: "Polygon", coordinates: polygons[0] }
        : { type: "MultiPolygon", coordinates: polygons };
    return geometryPointCount(merged) <= MAX_BOUNDARY_POINTS && hasLocalFarmExtent(merged)
      ? merged
      : null;
  }

  const normalizePolygonRings = (coordinates: unknown): Position[][] | null => {
    if (!Array.isArray(coordinates)) return null;
    const rings = coordinates.map(normalizeRing);
    if (rings.length === 0 || rings.some((ring) => ring === null)) return null;
    return rings as Position[][];
  };

  let geometry: SatelliteGeometry | null = null;
  if (root.type === "Polygon") {
    const rings = normalizePolygonRings(root.coordinates);
    if (rings) geometry = { type: "Polygon", coordinates: rings };
  } else if (root.type === "MultiPolygon" && Array.isArray(root.coordinates)) {
    const polygons = root.coordinates.map(normalizePolygonRings);
    if (polygons.length > 0 && polygons.every((polygon) => polygon !== null)) {
      geometry = {
        type: "MultiPolygon",
        coordinates: polygons as Position[][][],
      };
    }
  }

  if (
    !geometry ||
    geometryPointCount(geometry) > MAX_BOUNDARY_POINTS ||
    !hasLocalFarmExtent(geometry)
  ) {
    return null;
  }

  return geometry;
}

function parseKmlCoordinates(text: string): Position[] {
  return text
    .trim()
    .split(/\s+/)
    .map((entry) => {
      const values = entry.split(",");
      return [Number(values[0]), Number(values[1])] as Position;
    })
    .filter(isValidPosition);
}

function parseBoundaryFile(text: string, filename: string): SatelliteGeometry {
  const extension = filename.toLowerCase().split(".").pop();

  if (extension === "kml" || text.trimStart().startsWith("<")) {
    const document = new DOMParser().parseFromString(text, "application/xml");
    if (document.getElementsByTagName("parsererror").length > 0) {
      throw new Error("This KML file could not be read. Check that the file is valid.");
    }

    const polygonElements = Array.from(document.getElementsByTagName("*")).filter(
      (element) => element.localName === "Polygon",
    );
    const polygonCoordinates: Position[][][] = [];

    const getChildByLocalName = (parent: Element, name: string): Element | null =>
      Array.from(parent.getElementsByTagName("*")).find(
        (element) => element.localName === name,
      ) ?? null;

    for (const polygonElement of polygonElements) {
      const outerBoundary = getChildByLocalName(polygonElement, "outerBoundaryIs");
      const outerCoordinates = outerBoundary
        ? getChildByLocalName(outerBoundary, "coordinates")
        : null;
      const outerRing = outerCoordinates
        ? parseKmlCoordinates(outerCoordinates.textContent || "")
        : [];

      if (outerRing.length < 3) continue;
      const rings: Position[][] = [outerRing];

      const innerBoundaries = Array.from(polygonElement.getElementsByTagName("*")).filter(
        (element) => element.localName === "innerBoundaryIs",
      );
      for (const innerBoundary of innerBoundaries) {
        const innerCoordinates = getChildByLocalName(innerBoundary, "coordinates");
        if (!innerCoordinates) continue;
        const innerRing = parseKmlCoordinates(innerCoordinates.textContent || "");
        if (innerRing.length >= 3) rings.push(innerRing);
      }

      polygonCoordinates.push(rings);
    }

    if (polygonCoordinates.length === 0) {
      const coordinates = Array.from(document.getElementsByTagName("*")).find(
        (element) => element.localName === "coordinates",
      );
      const ring = coordinates
        ? parseKmlCoordinates(coordinates.textContent || "")
        : [];
      if (ring.length >= 3) polygonCoordinates.push([ring]);
    }

    const rawGeometry: unknown =
      polygonCoordinates.length === 1
        ? { type: "Polygon", coordinates: polygonCoordinates[0] }
        : { type: "MultiPolygon", coordinates: polygonCoordinates };
    const geometry = normalizeGeometry(rawGeometry);
    if (!geometry) {
      throw new Error(
        "KML must contain valid farm boundary polygons, with no more than 200 points in total.",
      );
    }
    return geometry;
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error("This file is not valid JSON or GeoJSON.");
  }

  const geometry = normalizeGeometry(parsed);
  if (!geometry) {
    throw new Error(
      "GeoJSON must contain a farm-sized Polygon or MultiPolygon with valid longitude/latitude coordinates and no more than 200 points.",
    );
  }
  return geometry;
}

function parseCoordinateText(text: string): SatelliteGeometry {
  const points: Position[] = [];
  const lines = text.split(/\r?\n/).map((line) => line.trim()).filter(Boolean);

  for (const line of lines) {
    const parts = line.split(/[,\s]+/).filter(Boolean);
    if (parts.length < 2) {
      throw new Error("Each row must contain latitude and longitude separated by a comma.");
    }
    const latitude = Number(parts[0]);
    const longitude = Number(parts[1]);
    const point: Position = [longitude, latitude];
    if (!isValidPosition(point)) {
      throw new Error("One or more coordinates are invalid. Use latitude, longitude in decimal degrees.");
    }
    points.push(point);
  }

  const geometry = normalizeGeometry({
    type: "Polygon",
    coordinates: [points],
  });
  if (!geometry || geometry.type !== "Polygon") {
    throw new Error("Enter at least three valid corner points for a small farm boundary.");
  }
  return geometry;
}

function getRings(geometry: SatelliteGeometry): Position[][] {
  return geometry.type === "Polygon"
    ? geometry.coordinates
    : geometry.coordinates.flat();
}

function getOutlinePoints(geometry: SatelliteGeometry): string[] {
  const rings = getRings(geometry).filter((ring) => ring.length > 0);
  const allPoints = rings.flat();
  const longitudes = allPoints.map((point) => point[0]);
  const latitudes = allPoints.map((point) => point[1]);
  const minLongitude = Math.min(...longitudes);
  const maxLongitude = Math.max(...longitudes);
  const minLatitude = Math.min(...latitudes);
  const maxLatitude = Math.max(...latitudes);
  const longitudeSpan = Math.max(maxLongitude - minLongitude, 0.000001);
  const latitudeSpan = Math.max(maxLatitude - minLatitude, 0.000001);

  return rings.map((ring) =>
    ring
      .map((point) => {
        const x = 20 + ((point[0] - minLongitude) / longitudeSpan) * 280;
        const y = 200 - ((point[1] - minLatitude) / latitudeSpan) * 180;
        return x.toFixed(1) + "," + y.toFixed(1);
      })
      .join(" "),
  );
}


function parseImageryBounds(value: string | null): [number, number, number, number] | null {
  if (!value) return null;
  const values = value.split(",").map(Number);
  if (values.length !== 4 || !values.every(Number.isFinite) || values[0] >= values[2] || values[1] >= values[3]) return null;
  return values as [number, number, number, number];
}
function getBoundaryOverlayPoints(geometry: SatelliteGeometry, bounds: [number, number, number, number]): string[] {
  const [west, south, east, north] = bounds;
  return getRings(geometry).map((ring) => ring.map(([longitude, latitude]) => {
    const x = ((longitude - west) / (east - west)) * 1000;
    const y = ((north - latitude) / (north - south)) * 1000;
    return x.toFixed(2) + "," + y.toFixed(2);
  }).join(" "));
}

function geometryToCoordinateText(geometry: SatelliteGeometry): string {
  const firstRing = getRings(geometry)[0] || [];
  return firstRing
    .slice(0, -1)
    .map((point) => point[1] + ", " + point[0])
    .join("\n");
}

function getGeometryWeatherCenter(
  geometry: SatelliteGeometry,
): { latitude: number; longitude: number } | null {
  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  let weightedLongitude = 0;
  let weightedLatitude = 0;
  let totalArea = 0;

  for (const polygon of polygons) {
    const ring = polygon[0] ?? [];
    if (ring.length < 4) continue;
    let twiceArea = 0;
    let longitudeNumerator = 0;
    let latitudeNumerator = 0;

    for (let index = 0; index < ring.length - 1; index += 1) {
      const [longitude, latitude] = ring[index];
      const [nextLongitude, nextLatitude] = ring[index + 1];
      const cross = longitude * nextLatitude - nextLongitude * latitude;
      twiceArea += cross;
      longitudeNumerator += (longitude + nextLongitude) * cross;
      latitudeNumerator += (latitude + nextLatitude) * cross;
    }

    if (Math.abs(twiceArea) < 1e-12) continue;
    const area = Math.abs(twiceArea) / 2;
    const centroidLongitude = longitudeNumerator / (3 * twiceArea);
    const centroidLatitude = latitudeNumerator / (3 * twiceArea);
    if (!Number.isFinite(centroidLongitude) || !Number.isFinite(centroidLatitude)) continue;

    weightedLongitude += centroidLongitude * area;
    weightedLatitude += centroidLatitude * area;
    totalArea += area;
  }

  if (totalArea > 0) {
    return {
      latitude: weightedLatitude / totalArea,
      longitude: weightedLongitude / totalArea,
    };
  }

  const points = polygons.flatMap((polygon) => (polygon[0] ?? []).slice(0, -1));
  if (!points.length) return null;
  return {
    latitude: points.reduce((sum, point) => sum + point[1], 0) / points.length,
    longitude: points.reduce((sum, point) => sum + point[0], 0) / points.length,
  };
}

function getOpenStreetMapContext(
  geometry: SatelliteGeometry,
): { embedUrl: string; mapUrl: string; latitude: number; longitude: number } | null {
  const centre = getGeometryWeatherCenter(geometry);
  if (!centre) return null;

  const polygons =
    geometry.type === "Polygon" ? [geometry.coordinates] : geometry.coordinates;
  const points = polygons.flatMap((polygon) => polygon.flat());
  if (!points.length) return null;

  const longitudes = points.map((point) => point[0]);
  const latitudes = points.map((point) => point[1]);
  const longitudeSpan = Math.max(...longitudes) - Math.min(...longitudes);
  const latitudeSpan = Math.max(...latitudes) - Math.min(...latitudes);
  const padding = Math.max(longitudeSpan, latitudeSpan, 0.002) * 0.65;

  const minLongitude = Math.max(-180, Math.min(...longitudes) - padding);
  const maxLongitude = Math.min(180, Math.max(...longitudes) + padding);
  const minLatitude = Math.max(-85, Math.min(...latitudes) - padding);
  const maxLatitude = Math.min(85, Math.max(...latitudes) + padding);
  const bounds = [
    minLongitude,
    minLatitude,
    maxLongitude,
    maxLatitude,
  ].map((value) => value.toFixed(6));

  const embedUrl = new URL("https://www.openstreetmap.org/export/embed.html");
  embedUrl.searchParams.set("bbox", bounds.join(","));
  embedUrl.searchParams.set("layer", "mapnik");
  embedUrl.searchParams.set(
    "marker",
    centre.latitude.toFixed(6) + "," + centre.longitude.toFixed(6),
  );

  const mapUrl = new URL("https://www.openstreetmap.org/");
  mapUrl.searchParams.set("mlat", centre.latitude.toFixed(6));
  mapUrl.searchParams.set("mlon", centre.longitude.toFixed(6));
  const mapSpan = Math.max(
    longitudeSpan * Math.cos((centre.latitude * Math.PI) / 180),
    latitudeSpan,
    0.0001,
  );
  const zoom = Math.max(
    10,
    Math.min(18, Math.floor(Math.log2(360 / mapSpan) - 1)),
  );
  mapUrl.hash =
    "map/" +
    zoom +
    "/" +
    centre.latitude.toFixed(6) +
    "/" +
    centre.longitude.toFixed(6);

  return {
    embedUrl: embedUrl.toString(),
    mapUrl: mapUrl.toString(),
    latitude: centre.latitude,
    longitude: centre.longitude,
  };
}


export default function SatelliteView({
  currentFarmName,
  farmId,
  onBack,
  onMenuNavigate,
  lang,
}: SatelliteViewProps) {
  const today = useMemo(() => new Date(), []);
  const thirtyDaysAgo = useMemo(() => {
    const date = new Date(today);
    date.setDate(date.getDate() - 30);
    return date;
  }, [today]);

  const [geometry, setGeometry] = useState<SatelliteGeometry | null>(null);
  const [coordinateText, setCoordinateText] = useState("");
  const [fileName, setFileName] = useState("");
  const [boundaryError, setBoundaryError] = useState<string | null>(null);
  const [boundarySaved, setBoundarySaved] = useState(false);
  const [isLoadingBoundary, setIsLoadingBoundary] = useState(true);
  const [isSavingBoundary, setIsSavingBoundary] = useState(false);
  const [isDeletingBoundary, setIsDeletingBoundary] = useState(false);
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>("checking");
  const [providerMessage, setProviderMessage] = useState("");
  const [satelliteMode, setSatelliteMode] = useState<"sentinel-2" | "sentinel-1" | "nasa-gibs">("sentinel-2");
  const [nasaOpenLayer, setNasaOpenLayer] = useState<NasaOpenLayer>("modis-terra-true-color");
  const [sentinel1Layer, setSentinel1Layer] = useState<Sentinel1Layer>("vv-backscatter");
  const [layer, setLayer] = useState<SatelliteLayer>("true-color");
  const [dateFrom, setDateFrom] = useState(localDateValue(thirtyDaysAgo));
  const [dateTo, setDateTo] = useState(localDateValue(today));
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [imageryUrl, setImageryUrl] = useState<string | null>(null);
  const [imageryBounds, setImageryBounds] = useState<[number, number, number, number] | null>(null);
  const [imageryRange, setImageryRange] = useState("");
  const [imagerySource, setImagerySource] = useState("");
  const [imageryError, setImageryError] = useState<string | null>(null);
  const [satelliteAIQuestion, setSatelliteAIQuestion] = useState("");
  const [satelliteAIMessages, setSatelliteAIMessages] = useState<SatelliteAIMessage[]>([]);
  const [isAskingSatelliteAI, setIsAskingSatelliteAI] = useState(false);
  const [isCreatingSatelliteReport, setIsCreatingSatelliteReport] = useState(false);
  const [satelliteAIError, setSatelliteAIError] = useState<string | null>(null);
  const [satelliteReport, setSatelliteReport] = useState<string | null>(null);
  const [satelliteReportImages, setSatelliteReportImages] = useState<SatelliteReportImage[]>([]);
  const [satelliteReportUnavailableLayers, setSatelliteReportUnavailableLayers] = useState<string[]>([]);
  const [satelliteReportRequestedCount, setSatelliteReportRequestedCount] = useState(0);
  const [satelliteReportGeneratedAt, setSatelliteReportGeneratedAt] = useState<string | null>(null);
  const [satelliteReportFrom, setSatelliteReportFrom] = useState<string | null>(null);
  const [satelliteReportTo, setSatelliteReportTo] = useState<string | null>(null);
  const [satelliteReportContextSaved, setSatelliteReportContextSaved] = useState(false);
  const [farmWeather, setFarmWeather] = useState<OpenMeteoForecast | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherError, setWeatherError] = useState<string | null>(null);
  const weatherCenter = useMemo(
    () => (geometry ? getGeometryWeatherCenter(geometry) : null),
    [geometry],
  );
  const openStreetMapContext = useMemo(
    () => (geometry ? getOpenStreetMapContext(geometry) : null),
    [geometry],
  );

  useEffect(() => {
    let active = true;
    setIsLoadingBoundary(true);
    setBoundaryError(null);
    setGeometry(null);
    setCoordinateText("");
    setFileName("");
    setBoundarySaved(false);
    setImageryUrl(null);
    setImageryBounds(null);
    setImageryError(null);
    setSatelliteReport(null);
    setSatelliteReportImages([]);
    setSatelliteReportUnavailableLayers([]);
    setSatelliteReportRequestedCount(0);
    setSatelliteReportGeneratedAt(null);
    setSatelliteReportFrom(null);
    setSatelliteReportTo(null);
    setSatelliteReportContextSaved(false);
    setSatelliteAIMessages([]);
    setSatelliteAIError(null);

    apiFetch("/api/satellite/boundaries/" + encodeURIComponent(farmId))
      .then(async (response) => {
        if (!response.ok) {
          const payload = (await response.json().catch(() => ({}))) as { error?: string };
          throw new Error(payload.error || "Could not load this farm's saved boundary.");
        }
        return (await response.json()) as SavedBoundaryResponse;
      })
      .then((result) => {
        if (!active) return;
        const restored = normalizeGeometry(result.boundary?.geometry);
        if (restored) {
          setGeometry(restored);
          setCoordinateText(geometryToCoordinateText(restored));
          setFileName("Saved to your SENSOTECH account");
          setBoundarySaved(true);
        } else {
          setGeometry(null);
          setBoundarySaved(false);
        }
      })
      .catch((error) => {
        if (!active) return;
        setBoundaryError(
          error instanceof Error ? error.message : "Could not load the saved farm boundary.",
        );
      })
      .finally(() => {
        if (active) setIsLoadingBoundary(false);
      });

    return () => {
      active = false;
    };
  }, [farmId]);

  useEffect(() => {
    let active = true;
    setFarmWeather(null);
    setWeatherError(null);

    if (!weatherCenter || !boundarySaved) {
      setWeatherLoading(false);
      return () => {
        active = false;
      };
    }

    setWeatherLoading(true);
    getOpenMeteoForecastForCoordinates(
      weatherCenter.latitude,
      weatherCenter.longitude,
      5,
    )
      .then((forecast) => {
        if (active) setFarmWeather(forecast);
      })
      .catch((error) => {
        if (!active) return;
        setWeatherError(
          error instanceof Error
            ? error.message
            : "Farm weather is temporarily unavailable.",
        );
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });

    return () => {
      active = false;
    };
  }, [weatherCenter, boundarySaved]);

  useEffect(() => {
    let active = true;
    setProviderStatus("checking");
    apiFetch("/api/satellite/status")
      .then(async (response) => {
        if (!response.ok) throw new Error("Satellite API status is unavailable.");
        return (await response.json()) as {
          configured?: boolean;
          provider?: string;
          collection?: string;
          boundaryStorage?: string;
        };
      })
      .then((status) => {
        if (!active) return;
        setProviderStatus(status.configured ? "connected" : "needs-credentials");
        setProviderMessage(
          (status.configured
            ? (status.provider || "Copernicus Data Space Ecosystem") +
              " · " +
              (status.collection || "Sentinel-2 L2A")
            : "Copernicus credentials are not configured on the API server yet.") +
            (status.boundaryStorage ? " · Boundary sync: " + status.boundaryStorage : ""),
        );
      })
      .catch(() => {
        if (!active) return;
        setProviderStatus("unavailable");
        setProviderMessage("Could not reach the satellite API. Check the SENSOTECH API service.");
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (imageryUrl) URL.revokeObjectURL(imageryUrl);
    };
  }, [imageryUrl]);

  const handleFileImport = async (file?: File) => {
    if (!file) return;
    setBoundaryError(null);
    try {
      const text = await file.text();
      const imported = parseBoundaryFile(text, file.name);
      setGeometry(imported);
      setCoordinateText(geometryToCoordinateText(imported));
      setFileName(file.name);
      setBoundarySaved(false);
      setImageryUrl(null);
      setImageryBounds(null);
      setImageryError(null);
    } catch (error) {
      setBoundaryError(
        error instanceof Error ? error.message : "The boundary file could not be imported.",
      );
    }
  };

  const handleCoordinateApply = () => {
    setBoundaryError(null);
    try {
      const parsed = parseCoordinateText(coordinateText);
      setGeometry(parsed);
      setFileName("GPS coordinates");
      setBoundarySaved(false);
      setImageryUrl(null);
      setImageryBounds(null);
      setImageryError(null);
    } catch (error) {
      setBoundaryError(
        error instanceof Error ? error.message : "Coordinates could not be used.",
      );
    }
  };

  const handleSaveBoundary = async () => {
    if (!geometry || isSavingBoundary) return;
    setIsSavingBoundary(true);
    setBoundaryError(null);

    try {
      const response = await apiFetch(
        "/api/satellite/boundaries/" + encodeURIComponent(farmId),
        {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ geometry }),
        },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Could not save the farm boundary.");
      }
      setBoundarySaved(true);
      setFileName("Saved to your SENSOTECH account");
    } catch (error) {
      setBoundarySaved(false);
      setBoundaryError(
        error instanceof Error ? error.message : "Could not save the farm boundary.",
      );
    } finally {
      setIsSavingBoundary(false);
    }
  };

  const handleRemoveBoundary = async () => {
    if (isDeletingBoundary) return;
    if (!boundarySaved) {
      setGeometry(null);
      setCoordinateText("");
      setFileName("");
      setImageryUrl(null);
      setImageryBounds(null);
      setImageryError(null);
      setBoundaryError(null);
      return;
    }
    setIsDeletingBoundary(true);
    setBoundaryError(null);
    try {
      const response = await apiFetch(
        "/api/satellite/boundaries/" + encodeURIComponent(farmId),
        { method: "DELETE" },
      );
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Could not remove the saved farm boundary.");
      }
      setGeometry(null);
      setCoordinateText("");
      setFileName("");
      setBoundarySaved(false);
      setImageryUrl(null);
      setImageryBounds(null);
      setImageryError(null);
    } catch (error) {
      setBoundaryError(
        error instanceof Error ? error.message : "Could not remove the saved farm boundary.",
      );
    } finally {
      setIsDeletingBoundary(false);
    }
  };

  const handleGenerateImagery = async () => {
    if (!geometry || !boundarySaved) return;
    setIsLoadingImage(true);
    setImageryError(null);

    try {
      const response = await apiFetch("/api/satellite/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geometry,
          layer,
          from: satelliteMode === "nasa-gibs" ? dateTo : dateFrom,
          to: dateTo,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Satellite imagery could not be generated.");
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("image/png")) {
        throw new Error("Satellite service returned an unexpected image format.");
      }

      const blob = await response.blob();
      if (!blob.size) throw new Error("Satellite service returned an empty image.");

      setImageryUrl(URL.createObjectURL(blob));
      setImageryBounds(parseImageryBounds(response.headers.get("x-satellite-bounds")));
      setImageryRange(dateFrom + " to " + dateTo);
      setImagerySource(
        response.headers.get("x-satellite-source") || "Copernicus Sentinel-2 L2A",
      );
    } catch (error) {
      setImageryError(
        error instanceof Error ? error.message : "Satellite imagery is unavailable.",
      );
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handleGenerateSentinel1Imagery = async () => {
    if (!geometry || !boundarySaved) return;
    setIsLoadingImage(true);
    setImageryError(null);

    try {
      const response = await apiFetch("/api/satellite/sentinel-1/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          geometry,
          layer: sentinel1Layer,
          from: dateFrom,
          to: dateTo,
        }),
      });

      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "Sentinel-1 radar imagery could not be generated.");
      }

      const contentType = response.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("image/png")) {
        throw new Error("Sentinel-1 service returned an unexpected image format.");
      }

      const blob = await response.blob();
      if (!blob.size) throw new Error("Sentinel-1 service returned an empty image.");

      setImageryUrl(URL.createObjectURL(blob));
      setImageryBounds(parseImageryBounds(response.headers.get("x-satellite-bounds")));
      setImageryRange(dateFrom + " to " + dateTo);
      setImagerySource(
        response.headers.get("x-satellite-source") || "Copernicus Sentinel-1 GRD",
      );
    } catch (error) {
      setImageryError(
        error instanceof Error ? error.message : "Sentinel-1 radar imagery is unavailable.",
      );
    } finally {
      setIsLoadingImage(false);
    }
  };


  const handleGenerateNasaGibsImagery = async () => {
    if (!geometry || !boundarySaved) return;
    setIsLoadingImage(true);
    setImageryError(null);
    try {
      const response = await apiFetch("/api/satellite/nasa-gibs/preview", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geometry, layer: nasaOpenLayer, from: dateTo, to: dateTo }),
      });
      if (!response.ok) {
        const payload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(payload.error || "NASA GIBS imagery could not be generated.");
      }
      const contentType = response.headers.get("content-type") || "";
      if (!contentType.toLowerCase().includes("image/")) {
        throw new Error("NASA GIBS returned an unsupported image format.");
      }
      const blob = await response.blob();
      if (!blob.size) throw new Error("NASA GIBS returned an empty image.");
      setImageryUrl(URL.createObjectURL(blob));
      setImageryBounds(
        nasaOpenLayer === "ecostress-iss-thermal"
          ? null
          : parseImageryBounds(response.headers.get("x-satellite-bounds")),
      );
      const acquiredDate = response.headers.get("x-satellite-date-range") || dateTo;
      const nasaDateAdjusted = response.headers.get("x-satellite-date-adjusted") === "true";
      setImageryRange(
        nasaOpenLayer === "ecostress-iss-thermal"
          ? "ECOSTRESS acquisition " + acquiredDate
          : nasaDateAdjusted
            ? "Latest available: " + acquiredDate + " (up to " + dateTo + ")"
            : "Latest available: " + acquiredDate,
      );
      setImagerySource(response.headers.get("x-satellite-source") || "NASA GIBS");
    } catch (error) {
      setImageryError(error instanceof Error ? error.message : "NASA GIBS imagery is unavailable.");
    } finally {
      setIsLoadingImage(false);
    }
  };

  const handleSatelliteAI = async (
    questionOverride?: string,
    intent: "chat" | "report" = "chat",
  ) => {
    const question = (questionOverride ?? satelliteAIQuestion).trim();
    if (!question || !geometry || !boundarySaved || isAskingSatelliteAI || isCreatingSatelliteReport) {
      return;
    }

    const history = intent === "chat" ? satelliteAIMessages.slice(-8) : [];
    if (intent === "chat") {
      setSatelliteAIMessages((current) => [...current, { role: "user", content: question }]);
      setSatelliteAIQuestion("");
    } else {
      setSatelliteAIMessages([]);
      setSatelliteReport(null);
      setSatelliteReportImages([]);
      setSatelliteReportUnavailableLayers([]);
      setSatelliteReportRequestedCount(0);
      setSatelliteReportGeneratedAt(null);
      setSatelliteReportFrom(null);
      setSatelliteReportTo(null);
      setSatelliteReportContextSaved(false);
    }
    setSatelliteAIError(null);
    if (intent === "report") setIsCreatingSatelliteReport(true);
    else setIsAskingSatelliteAI(true);

    try {
      const response = await apiFetch("/api/satellite/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          farmId,
          farmName: currentFarmName,
          question,
          language: lang,
          intent,
          satelliteMode,
          layer: satelliteMode === "sentinel-2" ? layer : satelliteMode === "sentinel-1" ? sentinel1Layer : nasaOpenLayer,
          from: dateFrom,
          to: dateTo,
          history,
          reportContext: intent === "chat" ? satelliteReport : undefined,
          reportGeneratedAt: intent === "chat" ? satelliteReportGeneratedAt : undefined,
          reportImageCount: intent === "chat" ? satelliteReportImages.length : undefined,
        }),
      });
      const payload = (await response.json().catch(() => ({}))) as {
        answer?: string;
        error?: string;
        images?: SatelliteReportImage[];
        unavailableLayers?: string[];
        requestedImageCount?: number;
        generatedAt?: string;
        advisorContextSaved?: boolean;
        from?: string;
        to?: string;
      };
      if (!response.ok || !payload.answer) {
        throw new Error(payload.error || "Satellite AI could not answer right now.");
      }

      if (intent === "report") {
        setSatelliteReport(payload.answer);
        setSatelliteReportImages(Array.isArray(payload.images) ? payload.images : []);
        setSatelliteReportUnavailableLayers(
          Array.isArray(payload.unavailableLayers) ? payload.unavailableLayers : [],
        );
        setSatelliteReportRequestedCount(
          Number.isFinite(payload.requestedImageCount) ? Number(payload.requestedImageCount) : 45,
        );
        setSatelliteReportGeneratedAt(payload.generatedAt || new Date().toISOString());
        setSatelliteReportFrom(payload.from || dateFrom);
        setSatelliteReportTo(payload.to || dateTo);
        setSatelliteReportContextSaved(payload.advisorContextSaved === true);
      } else {
        setSatelliteAIMessages((current) => [
          ...current,
          { role: "assistant", content: payload.answer as string },
        ]);
      }
    } catch (error) {
      setSatelliteAIError(
        error instanceof Error ? error.message : "Satellite AI is temporarily unavailable.",
      );
    } finally {
      setIsAskingSatelliteAI(false);
      setIsCreatingSatelliteReport(false);
    }
  };

  const handleDownloadSatelliteReport = () => {
    if (!satelliteReport) return;
    const imageSections = satelliteReportImages.map((image, index) => {
      const overlayPoints = geometry && image.bounds
        ? getBoundaryOverlayPoints(geometry, image.bounds)
        : [];
      const overlay = overlayPoints.length
        ? `<svg viewBox="0 0 1000 1000" preserveAspectRatio="none" aria-label="Saved farm boundary" style="position:absolute;inset:0;width:100%;height:100%;pointer-events:none;">${overlayPoints.map((points) => `<polygon points="${points}" fill="rgba(248,45,65,0.10)" stroke="#ff334f" stroke-width="4" stroke-dasharray="12 8" stroke-linejoin="round"/>`).join("")}</svg>`
        : "";
      return `
        <figure class="evidence">
          <figcaption><strong>${index + 1}. ${escapeHtml(image.label)}</strong><br/>
            <span>${escapeHtml(image.source)} · ${escapeHtml(image.resolution)} · ${escapeHtml(image.observation)}</span>
            <p>${escapeHtml(image.meaning)}<br/><em>${escapeHtml(image.limitation)}</em></p>
          </figcaption>
          <div class="image-wrap"><img src="data:${image.mimeType};base64,${image.data}" alt="${escapeHtml(image.label)}"/>${overlay}</div>
        </figure>`;
    }).join("");
    const dateLabel = "Observation window: " + (satelliteReportFrom || dateFrom) + " to " + (satelliteReportTo || dateTo);
    const unavailable = satelliteReportUnavailableLayers.length
      ? `<p class="muted">Unavailable layers not analysed: ${escapeHtml(satelliteReportUnavailableLayers.join(", "))}</p>`
      : "";
    const html = `<!doctype html>
<html lang="${lang}">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>SENSOTECH — ${escapeHtml(currentFarmName)} satellite field report</title>
<style>
  body{font-family:Arial,sans-serif;color:#17231b;max-width:1100px;margin:0 auto;padding:32px;line-height:1.55}
  h1,h2{color:#14532d} h1{margin-bottom:4px} .meta,.muted{color:#52645a;font-size:13px}
  .report-text{white-space:pre-wrap;border-top:1px solid #d8e2da;padding-top:20px}
  .evidence-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:18px;margin-top:18px}
  .evidence{margin:0;border:1px solid #d8e2da;border-radius:10px;overflow:hidden;break-inside:avoid}
  .evidence figcaption{padding:12px;font-size:12px}.evidence figcaption span{color:#52645a}
  .evidence figcaption p{margin:8px 0 0}.evidence figcaption em{color:#6b5540}
  .image-wrap{position:relative;background:#111}.image-wrap img{display:block;width:100%;height:auto}
  @media(max-width:700px){body{padding:16px}.evidence-grid{grid-template-columns:1fr}}
  @media print{body{max-width:none;padding:12mm}.evidence-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.evidence{break-inside:avoid}}
</style>
</head>
<body>
  <h1>SENSOTECH — ${escapeHtml(currentFarmName)}</h1>
  <h2>Multi-layer satellite field report</h2>
  <p class="meta">${escapeHtml(dateLabel)} · ${satelliteReportImages.length}/${satelliteReportRequestedCount || 45} images included · Generated: ${escapeHtml(satelliteReportGeneratedAt || "")}</p>
  <section class="report-text">${escapeHtml(satelliteReport)}</section>
  <section>
    <h2>Satellite image evidence</h2>
    <p class="muted">Every image successfully retrieved for this report is shown below. Red dashed outline marks the saved farm boundary when the source image has matching geographic bounds. Coarse regional images must not be treated as field-level measurements.</p>
    ${unavailable}
    <div class="evidence-grid">${imageSections}</div>
  </section>
  <p class="muted">Satellite imagery is field-scale evidence only. Verify concerns through field scouting, soil testing and calibrated sensor readings. No single image confirms pest, disease, nutrient deficiency or an exact irrigation/fertilizer requirement.</p>
</body>
</html>`;
    const blob = new Blob([html], { type: "text/html;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "SENSOTECH-" + farmId + "-multi-layer-satellite-report.html";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  };

  const selectedLayer = SATELLITE_LAYERS.find((item) => item.id === layer) ?? SATELLITE_LAYERS[0];
  const selectedSentinel1Layer =
    SENTINEL1_LAYERS.find((item) => item.id === sentinel1Layer) ?? SENTINEL1_LAYERS[0];
  const selectedNasaOpenLayer =
    NASA_OPEN_LAYERS.find((item) => item.id === nasaOpenLayer) ?? NASA_OPEN_LAYERS[0];
  const outlinePoints = geometry ? getOutlinePoints(geometry) : [];
  const boundaryPointCount = geometry ? geometryPointCount(geometry) : 0;
  const imageryCanBeGenerated =
    Boolean(geometry && boundarySaved) &&
    (providerStatus === "connected" || satelliteMode === "nasa-gibs") &&
    !isLoadingBoundary &&
    !isLoadingImage &&
    Boolean(dateFrom && dateTo);

  return (
    <main
      className="sens-app-screen sens-app-satellite relative min-h-screen overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(20, 83, 45, 0.35), transparent 55%), #020a04",
      }}
    >
      <div className="sens-app-inner relative z-10 flex min-h-screen flex-col">
        <header
          className="sens-app-header flex items-center gap-3 border-b px-4 py-4"
          style={{ borderColor: "rgba(74, 222, 128, 0.15)" }}
        >
          <AppSidebar currentFarmName={currentFarmName} onNavigate={onMenuNavigate} />
          <button
            type="button"
            onClick={onBack}
            aria-label="Back to home"
            className="flex h-10 w-10 items-center justify-center rounded-xl"
            style={{
              background: "rgba(74, 222, 128, 0.1)",
              border: "1px solid rgba(74, 222, 128, 0.25)",
            }}
          >
            <ArrowLeft size={19} color="#4ade80" />
          </button>
          <div className="min-w-0 flex-1">
            <p className="text-xs font-bold tracking-[0.16em] text-green-300/70">SENSOTECH</p>
            <h1 className="truncate text-lg font-black text-white">Satellite Intelligence</h1>
            <p className="text-xs text-white/50">{currentFarmName}</p>
          </div>
          <span
            className="hidden rounded-full px-3 py-1 text-[10px] font-bold uppercase tracking-wide sm:inline-flex"
            style={{
              color: "#bbf7d0",
              border: "1px solid rgba(74,222,128,0.25)",
              background: "rgba(74,222,128,0.08)",
            }}
          >
            Phase 3
          </span>
        </header>

        <div className="sens-app-content sens-satellite-content mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 pb-10 sm:px-6">
          <section
            className="rounded-2xl border p-4 sm:p-5"
            style={{
              background: "rgba(4, 20, 9, 0.82)",
              borderColor: "rgba(74, 222, 128, 0.18)",
            }}
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="mb-2 flex items-center gap-2 text-green-300">
                  <Satellite size={18} />
                  <span className="text-xs font-bold uppercase tracking-[0.16em]">Satellite data connection</span>
                </div>
                <h2 className="text-lg font-bold text-white">Copernicus Sentinel + NASA open satellite imagery</h2>
                <p className="mt-1 max-w-2xl text-sm text-white/55">
                  Sentinel-2 optical, Sentinel-1 radar, NASA GIBS including GPM rainfall and SMAP regional context, plus ISRO NISAR/Resourcesat/EOS-04 previews when Bhoonidhi access is configured. EOS-04's 500 m soil-moisture product is regional context only. Regional layers never replace field scouting.
                </p>
              </div>
              <div
                className="flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold"
                style={{
                  background:
                    providerStatus === "connected" || (satelliteMode === "nasa-gibs" && providerStatus !== "unavailable" && providerStatus !== "checking")
                      ? "rgba(34,197,94,0.12)"
                      : "rgba(250,204,21,0.09)",
                  border:
                    providerStatus === "connected" || (satelliteMode === "nasa-gibs" && providerStatus !== "unavailable" && providerStatus !== "checking")
                      ? "1px solid rgba(74,222,128,0.3)"
                      : "1px solid rgba(250,204,21,0.22)",
                  color: providerStatus === "connected" || (satelliteMode === "nasa-gibs" && providerStatus !== "unavailable" && providerStatus !== "checking") ? "#86efac" : "#fde68a",
                }}
              >
                {providerStatus === "checking" ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : providerStatus === "connected" || (satelliteMode === "nasa-gibs" && providerStatus !== "unavailable") ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <AlertCircle size={14} />
                )}
                {providerStatus === "checking"
                  ? "Checking connection"
                  : providerStatus === "connected"
                    ? "Copernicus connected"
                    : satelliteMode === "nasa-gibs" && providerStatus !== "unavailable"
                      ? "NASA GIBS available · free"
                      : providerStatus === "unavailable"
                        ? "API unavailable"
                        : "Setup required"}
              </div>
            </div>
            {providerMessage && satelliteMode !== "nasa-gibs" && <p className="mt-3 text-xs text-white/45">{providerMessage}</p>}
          </section>

          {providerStatus === "needs-credentials" && satelliteMode !== "nasa-gibs" && (
            <section
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "rgba(35, 27, 8, 0.48)",
                borderColor: "rgba(250, 204, 21, 0.2)",
              }}
            >
              <h3 className="font-bold text-amber-100">Connect the satellite data provider</h3>
              <ol className="mt-3 list-decimal space-y-2 pl-5 text-sm text-white/70">
                <li>
                  Create/sign in to a Copernicus Data Space account at{" "}
                  <a
                    className="font-semibold text-green-300 underline underline-offset-2"
                    href="https://dataspace.copernicus.eu/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    dataspace.copernicus.eu <ExternalLink className="inline" size={12} />
                  </a>
                  .
                </li>
                <li>
                  Open the{" "}
                  <a
                    className="font-semibold text-green-300 underline underline-offset-2"
                    href="https://shapps.dataspace.copernicus.eu/dashboard/"
                    target="_blank"
                    rel="noreferrer"
                  >
                    Sentinel Hub dashboard <ExternalLink className="inline" size={12} />
                  </a>{" "}
                  and create an OAuth client from User Settings.
                </li>
                <li>
                  In the Render API service, add <code className="rounded bg-black/30 px-1 py-0.5 text-amber-100">CDSE_CLIENT_ID</code> and{" "}
                  <code className="rounded bg-black/30 px-1 py-0.5 text-amber-100">CDSE_CLIENT_SECRET</code> as environment secrets, then redeploy the API.
                </li>
              </ol>
              <p className="mt-3 text-xs text-amber-100/70">
                Keep the client secret in Render only. Never paste it into the website code or a public chat.
              </p>
            </section>
          )}

          <div className="grid gap-5 lg:grid-cols-[minmax(0,1.1fr)_minmax(300px,0.9fr)]">
            <section
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "rgba(4, 20, 9, 0.82)",
                borderColor: "rgba(74, 222, 128, 0.18)",
              }}
            >
              <div className="mb-4 flex items-center justify-between gap-3">
                <div>
                  <div className="mb-1 flex items-center gap-2 text-green-300">
                    <MapPin size={16} />
                    <span className="text-xs font-bold uppercase tracking-[0.14em]">Farm boundary</span>
                  </div>
                  <h2 className="text-lg font-bold text-white">Set the field area</h2>
                </div>
                {geometry && (boundarySaved ? (
                  <AlertDialog>
                    <AlertDialogTrigger asChild>
                      <button
                        type="button"
                        disabled={isDeletingBoundary || isLoadingBoundary}
                        aria-busy={isDeletingBoundary || isLoadingBoundary}
                        className="sens-adaptive-touch-target sens-destructive-text"
                        aria-label={BOUNDARY_CLEAR_COPY[lang].triggerLabel}
                      >
                        {isDeletingBoundary ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                        Clear
                      </button>
                    </AlertDialogTrigger>
                    <AlertDialogContent className="sens-destructive-dialog">
                      <div className="sens-destructive-dialog-icon">
                        <Trash2 size={20} />
                      </div>
                      <AlertDialogHeader className="sens-destructive-dialog-header">
                        <AlertDialogTitle className="sens-destructive-dialog-title">
                          {BOUNDARY_CLEAR_COPY[lang].title}
                        </AlertDialogTitle>
                        <AlertDialogDescription className="sens-destructive-dialog-description">
                          {BOUNDARY_CLEAR_COPY[lang].description}
                        </AlertDialogDescription>
                      </AlertDialogHeader>
                      <AlertDialogFooter className="sens-destructive-dialog-footer">
                        <AlertDialogCancel className="sens-destructive-cancel">
                          {BOUNDARY_CLEAR_COPY[lang].cancel}
                        </AlertDialogCancel>
                        <AlertDialogAction
                          className="sens-destructive-confirm"
                          onClick={() => void handleRemoveBoundary()}
                        >
                          {BOUNDARY_CLEAR_COPY[lang].confirm}
                        </AlertDialogAction>
                      </AlertDialogFooter>
                    </AlertDialogContent>
                  </AlertDialog>
                ) : (
                  <button
                    type="button"
                    onClick={() => void handleRemoveBoundary()}
                    disabled={isDeletingBoundary || isLoadingBoundary}
                    aria-busy={isDeletingBoundary || isLoadingBoundary}
                    className="sens-adaptive-touch-target sens-destructive-text"
                  >
                    {isDeletingBoundary ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    Clear
                  </button>
                ))}
              </div>

              <label
                className="flex cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed px-4 py-5 text-center transition hover:bg-green-400/5"
                style={{ borderColor: "rgba(74,222,128,0.3)" }}
              >
                <Upload size={22} className="mb-2 text-green-300" />
                <span className="text-sm font-semibold text-white">Upload KML or GeoJSON boundary</span>
                <span className="mt-1 text-xs text-white/45">.kml, .geojson or .json · Polygon / MultiPolygon · up to 200 points</span>
                <input
                  type="file"
                  accept=".kml,.geojson,.json,application/geo+json,application/json"
                  disabled={isLoadingBoundary || isSavingBoundary}
                  className="sr-only"
                  onChange={(event) => {
                    void handleFileImport(event.target.files?.[0]);
                    event.currentTarget.value = "";
                  }}
                />
              </label>

              <div className="my-4 flex items-center gap-3 text-[10px] font-bold uppercase tracking-[0.18em] text-white/30">
                <div className="h-px flex-1 bg-white/10" />
                or enter GPS points
                <div className="h-px flex-1 bg-white/10" />
              </div>

              <label className="mb-2 block text-sm font-medium text-white/80" htmlFor="satellite-coordinates">
                Boundary coordinates
              </label>
              <textarea
                id="satellite-coordinates"
                value={coordinateText}
                onChange={(event) => {
                  setCoordinateText(event.target.value);
                  setBoundarySaved(false);
                }}
                placeholder={"Latitude, longitude — one corner per line\n20.7050, 77.0010\n20.7055, 77.0016\n20.7048, 77.0020"}
                rows={5}
                className="w-full resize-y rounded-xl border px-3 py-3 font-mono text-xs text-white outline-none placeholder:text-white/25 focus:border-green-400/60"
                style={{
                  background: "rgba(0,0,0,0.24)",
                  borderColor: "rgba(255,255,255,0.12)",
                }}
              />
              <button
                type="button"
                onClick={handleCoordinateApply}
                className="sens-adaptive-touch-target sens-secondary-button sens-secondary-button--compact mt-2 rounded-lg px-3 py-2 text-xs font-semibold"
                style={{ borderColor: "rgba(74,222,128,0.25)" }}
              >
                Apply GPS coordinates
              </button>

              {boundaryError && (
                <p className="mt-3 flex items-start gap-2 text-xs text-red-200">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  {boundaryError}
                </p>
              )}

              {isLoadingBoundary && (
                <p className="mt-3 flex items-center gap-2 text-xs text-white/50">
                  <RefreshCw size={13} className="animate-spin" /> Loading your account's saved boundary…
                </p>
              )}

              {geometry && (
                <div className="mt-4 rounded-xl border p-3" style={{ borderColor: "rgba(74,222,128,0.2)", background: "rgba(74,222,128,0.04)" }}>
                  <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm font-semibold text-green-100">
                      <FileJson size={15} />
                      Boundary ready
                    </div>
                    <span className="text-[10px] text-white/45">{boundaryPointCount} points</span>
                  </div>
                  <svg
                    viewBox="0 0 320 220"
                    role="img"
                    aria-label="Preview of imported farm boundary outline"
                    className="h-40 w-full rounded-lg"
                    style={{ background: "rgba(0,0,0,0.2)" }}
                  >
                    <defs>
                      <pattern id="satellite-grid" width="32" height="32" patternUnits="userSpaceOnUse">
                        <path d="M 32 0 L 0 0 0 32" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="1" />
                      </pattern>
                    </defs>
                    <rect width="320" height="220" fill="url(#satellite-grid)" />
                    {outlinePoints.map((points, index) => (
                      <polygon
                        key={index}
                        points={points}
                        fill="rgba(74,222,128,0.17)"
                        stroke="#4ade80"
                        strokeWidth="2.5"
                        strokeLinejoin="round"
                      />
                    ))}
                  </svg>
                  <p className="mt-2 break-all text-[10px] text-white/45">{fileName || "GPS boundary"}</p>
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs text-white/50">
                      {boundarySaved ? "Saved securely to your account" : "Not saved yet"}
                    </span>
                    <button
                      type="button"
                      onClick={() => void handleSaveBoundary()}
                      disabled={isSavingBoundary || isLoadingBoundary}
                      aria-busy={isSavingBoundary || isLoadingBoundary}
                      className="rounded-lg px-3 py-2 text-xs font-bold text-[#041208] disabled:opacity-50"
                      style={{ background: "linear-gradient(135deg,#4ade80,#86efac)" }}
                    >
                      {isSavingBoundary ? "Saving…" : boundarySaved ? "Save again" : "Save to account"}
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-white/35">
                    Boundary syncs with your SENSOTECH account across signed-in devices. Clerk account metadata has a small storage quota; keep farm outlines simplified.
                  </p>
                </div>
              )}
            </section>

            <section
              className="rounded-2xl border p-4 sm:p-5"
              style={{
                background: "rgba(4, 20, 9, 0.82)",
                borderColor: "rgba(74, 222, 128, 0.18)",
              }}
            >
              <div className="mb-4 flex items-center gap-2 text-green-300">
                <ImageIcon size={17} />
                <span className="text-xs font-bold uppercase tracking-[0.14em]">Satellite imagery</span>
              </div>
              <h2 className="text-lg font-bold text-white">Generate a real satellite view</h2>
              <p className="mt-1 text-sm text-white/55">
                Choose Sentinel optical, Sentinel radar, or NASA open imagery including Landsat, MODIS, VIIRS and ECOSTRESS. ECOSTRESS uses NASA Earthdata granule discovery and a public browse preview.
              </p>

              <div className="satellite-mode-switch mt-4" role="group" aria-label="Satellite imagery source">
                <button
                  type="button"
                  onClick={() => {
                    setSatelliteMode("sentinel-2");
                    setImageryUrl(null);
      setImageryBounds(null);
                    setImageryError(null);
                  }}
                  aria-pressed={satelliteMode === "sentinel-2"}
                  className="satellite-mode-option" data-selected={satelliteMode === "sentinel-2"}
                >
                  <span className="satellite-mode-title">Sentinel-2</span>
                  <span className="satellite-mode-caption">Optical</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatelliteMode("sentinel-1");
                    setImageryUrl(null);
      setImageryBounds(null);
                    setImageryError(null);
                  }}
                  aria-pressed={satelliteMode === "sentinel-1"}
                  className="satellite-mode-option" data-selected={satelliteMode === "sentinel-1"}
                >
                  <span className="satellite-mode-title">Sentinel-1</span>
                  <span className="satellite-mode-caption">Radar</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatelliteMode("nasa-gibs");
                    setImageryUrl(null);
      setImageryBounds(null);
                    setImageryError(null);
                  }}
                  aria-pressed={satelliteMode === "nasa-gibs"}
                  className="satellite-mode-option" data-selected={satelliteMode === "nasa-gibs"}
                >
                  <span className="satellite-mode-title">NASA</span>
                  <span className="satellite-mode-caption">Landsat · MODIS · VIIRS · ECOSTRESS</span>
                </button>
              </div>

{satelliteMode === "sentinel-2" ? (
              <div className="mt-4 space-y-4">
                {SATELLITE_LAYER_GROUPS.map((group) => (
                  <div key={group.title}>
                    <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.15em] text-green-200/65">{group.title}</p>
                    <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                      {group.layers.map((option) => {
                        const active = layer === option.id;
                        return (
                          <button key={option.id} type="button" onClick={() => { setLayer(option.id); setImageryUrl(null);
      setImageryBounds(null); setImageryError(null); }} aria-pressed={active} title={option.note} className="satellite-layer-option" data-selected={active}>
                            <span className="block text-xs font-bold text-white">{option.label}</span>
                            <span className="mt-1 block text-[10px] leading-relaxed text-white/45">{option.description}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
) : satelliteMode === "sentinel-1" ? (
  <div className="mt-4 space-y-3">
    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-green-200/65">Sentinel-1 radar products</p>
    <div className="grid grid-cols-2 gap-2">
      {SENTINEL1_LAYERS.map((option) => {
        const active = sentinel1Layer === option.id;
        return (
          <button key={option.id} type="button" onClick={() => { setSentinel1Layer(option.id); setImageryUrl(null);
      setImageryBounds(null); setImageryError(null); }} aria-pressed={active} title={option.note} className="satellite-layer-option" data-selected={active}>
            <span className="block text-xs font-bold text-white">{option.label}</span>
            <span className="mt-1 block text-[10px] leading-relaxed text-white/45">{option.description}</span>
          </button>
        );
      })}
    </div>
  </div>
) : (
  <div className="mt-4 space-y-3">
    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-green-200/65">NASA open satellite browse layers</p>
    <div className="grid grid-cols-2 gap-2">
      {NASA_OPEN_LAYERS.map((option) => {
        const active = nasaOpenLayer === option.id;
        return (
          <button key={option.id} type="button" onClick={() => { setNasaOpenLayer(option.id); setImageryUrl(null);
      setImageryBounds(null); setImageryError(null); }} aria-pressed={active} title={option.note} className="satellite-layer-option" data-selected={active}>
            <span className="block text-xs font-bold text-white">{option.label}</span>
            <span className="mt-1 block text-[10px] leading-relaxed text-white/45">{option.description}</span>
          </button>
        );
      })}
    </div>
    <p className="rounded-lg border border-amber-300/15 bg-amber-400/5 p-3 text-[10px] leading-relaxed text-amber-100/75">SENSOTECH checks NASA GIBS dates for the selected layer, then tests up to 12 recent published dates for usable pixels around this farm. It displays the actual date of the first usable image. If all recent dates are blank or cloud-obscured, it reports that instead of showing a black image. MODIS/VIIRS provide coarse regional context (250 m–1 km). ECOSTRESS automatically selects the newest matching local observation within its 60-day search window; it shows surface skin temperature, not air or leaf temperature. For field-scale crop analysis, use Sentinel-2 and ground sensor readings.</p>
  </div>
)}

              <div className="mt-3 rounded-lg border p-3" style={{ borderColor: "rgba(74,222,128,0.16)", background: "rgba(74,222,128,0.04)" }}>
                <p className="text-xs font-semibold text-green-100">About {satelliteMode === "sentinel-2" ? selectedLayer.label : satelliteMode === "sentinel-1" ? selectedSentinel1Layer.label : selectedNasaOpenLayer.label}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-white/55">{satelliteMode === "sentinel-2" ? selectedLayer.note : satelliteMode === "sentinel-1" ? selectedSentinel1Layer.note : selectedNasaOpenLayer.note}</p>
              </div>

              <div className={`mt-4 grid ${satelliteMode === "nasa-gibs" ? "grid-cols-1" : "grid-cols-2"} gap-3`}>
                {satelliteMode !== "nasa-gibs" && (
                  <label className="block text-xs text-white/55">
                    From
                    <input
                      type="date"
                      value={dateFrom}
                      max={dateTo}
                      onChange={(event) => {
                        setDateFrom(event.target.value);
                        setImageryUrl(null);
      setImageryBounds(null);
                        setImageryError(null);
                      }}
                      className="mt-1 w-full rounded-lg border px-2 py-2 text-xs text-white"
                      style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
                    />
                  </label>
                )}
                <label className="block text-xs text-white/55">
                  {satelliteMode === "nasa-gibs" ? "Latest image up to" : "To"}
                  <input
                    type="date"
                    value={dateTo}
                    min={satelliteMode === "nasa-gibs" ? undefined : dateFrom}
                    max={localDateValue(today)}
                    onChange={(event) => {
                      setDateTo(event.target.value);
                      setImageryUrl(null);
      setImageryBounds(null);
                      setImageryError(null);
                    }}
                    className="mt-1 w-full rounded-lg border px-2 py-2 text-xs text-white"
                    style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void (satelliteMode === "sentinel-2" ? handleGenerateImagery() : satelliteMode === "sentinel-1" ? handleGenerateSentinel1Imagery() : handleGenerateNasaGibsImagery())}
                disabled={!imageryCanBeGenerated}
                aria-busy={isLoadingImage}
                className="sens-primary-button mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-35"
                style={{ background: "linear-gradient(135deg,#16a34a,#4ade80)", color: "#031207" }}
              >
                {isLoadingImage ? <RefreshCw size={16} className="animate-spin" /> : <Satellite size={16} />}
                {isLoadingImage ? "Processing satellite data…" : "Generate satellite view"}
              </button>

              {!geometry && (
                <p className="mt-2 text-xs text-amber-100/60">Add and save this farm's boundary to enable satellite processing.</p>
              )}
              {geometry && !boundarySaved && (
                <p className="mt-2 text-xs text-amber-100/60">Save this boundary to your SENSOTECH account before generating imagery.</p>
              )}
              {providerStatus === "unavailable" && (
                <p className="mt-2 text-xs text-amber-100/60">The satellite API status could not be checked. Verify the Render API service is online.</p>
              )}
              {imageryError && (
                <p className="mt-3 flex items-start gap-2 text-xs text-red-200">
                  <AlertCircle size={14} className="mt-0.5 shrink-0" />
                  {imageryError}
                </p>
              )}

              {imageryUrl && (
                <div className="mt-4 overflow-hidden rounded-xl border" style={{ borderColor: "rgba(74,222,128,0.28)" }}>
                  <div className="relative w-full bg-black">
                    <div className="absolute left-3 top-3 z-10 rounded-full border border-red-300/40 bg-black/70 px-3 py-1.5 text-[10px] font-semibold text-red-100">
                      - - - Your saved farm boundary
                    </div>
                    <img
                      src={imageryUrl}
                      alt={`${satelliteMode === "sentinel-2" ? selectedLayer.label : satelliteMode === "sentinel-1" ? selectedSentinel1Layer.label : selectedNasaOpenLayer.label} satellite analysis of ${currentFarmName}`}
                      className="block h-auto w-full object-contain"
                    />
                    {geometry && imageryBounds && (
                      <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" role="img" aria-label={`Saved farm boundary for ${currentFarmName}`}>
                        {getBoundaryOverlayPoints(geometry, imageryBounds).map((points, index) => (
                          <polygon key={index} points={points} fill="rgba(248, 45, 65, 0.10)" stroke="#ff334f" strokeWidth="4" strokeDasharray="12 8" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                        ))}
                      </svg>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3" style={{ background: "rgba(0,0,0,0.3)" }}>
                    <div>
                      <p className="text-xs font-bold text-green-100">{(satelliteMode === "sentinel-2" ? selectedLayer.label : satelliteMode === "sentinel-1" ? selectedSentinel1Layer.label : selectedNasaOpenLayer.label) + " layer"}</p>
                      <p className="text-[10px] text-white/45">{imagerySource} · {imageryRange}</p>
                    </div>
                    <span className="rounded-full px-2 py-1 text-[9px] font-semibold text-green-200" style={{ background: "rgba(74,222,128,0.1)" }}>
                      Satellite result
                    </span>
                  </div>
                </div>
              )}
              {satelliteMode === "sentinel-2" && layer === "ndvi" && (
                <div className="mt-3 rounded-lg p-3" style={{ background: "rgba(74,222,128,0.05)" }}>
                  <p className="text-xs font-semibold text-green-100">How to read NDVI</p>
                  <div className="mt-2 flex h-2 overflow-hidden rounded-full">
                    <div className="flex-1 bg-red-500" />
                    <div className="flex-1 bg-orange-400" />
                    <div className="flex-1 bg-yellow-300" />
                    <div className="flex-1 bg-lime-400" />
                    <div className="flex-1 bg-green-500" />
                  </div>
                  <div className="mt-1 flex justify-between text-[9px] text-white/45">
                    <span>Low greenness</span>
                    <span>High greenness</span>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-white/50">
                    NDVI indicates vegetation greenness, not a direct measurement of nutrients, disease, or yield. Clouds and shadows are masked.
                  </p>
                </div>
              )}
            </section>
          </div>

          {satelliteMode === "nasa-gibs" && (
            <ModisInsights
              farmId={farmId}
              farmName={currentFarmName}
              boundarySaved={boundarySaved}
            />
          )}

          <section
            className="rounded-2xl border p-4 sm:p-5"
            style={{
              background: "rgba(4, 20, 9, 0.9)",
              borderColor: "rgba(96, 165, 250, 0.24)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.25)" }}
                >
                  <MapPin size={19} className="text-sky-300" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">Farm location map · OpenStreetMap</h2>
                  <p className="mt-1 text-xs text-white/45">Roads, villages, waterways and nearby places</p>
                </div>
              </div>
              {openStreetMapContext && (
                <a
                  href={openStreetMapContext.mapUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="rounded-lg border border-sky-300/20 px-3 py-2 text-[11px] font-semibold text-sky-100 transition hover:bg-sky-300/10"
                >
                  Open full map <ExternalLink size={12} className="ml-1 inline" />
                </a>
              )}
            </div>

            {!boundarySaved || !openStreetMapContext ? (
              <p className="mt-4 text-sm text-white/55">
                Save this farm's boundary to open its location on OpenStreetMap.
              </p>
            ) : (
              <>
                <div className="mt-4 overflow-hidden rounded-xl border border-white/10 bg-black/20">
                  <iframe
                    title={"OpenStreetMap location of " + currentFarmName}
                    src={openStreetMapContext.embedUrl}
                    loading="lazy"
                    className="block h-[300px] w-full border-0 sm:h-[360px]"
                    allowFullScreen
                  />
                </div>
                <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[10px] text-white/45">
                  <span>
                    Farm centre: {openStreetMapContext.latitude.toFixed(5)}, {openStreetMapContext.longitude.toFixed(5)}
                  </span>
                  <a
                    href="https://www.openstreetmap.org/fixthemap"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-200/70 underline underline-offset-2"
                  >
                    Report a map issue
                  </a>
                </div>
                <p className="mt-2 text-[10px] leading-relaxed text-white/40">
                  Map data{" "}
                  <a
                    href="https://www.openstreetmap.org/copyright"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-200/75 underline underline-offset-2"
                  >
                    © OpenStreetMap contributors
                  </a>{" "}
                  · licensed under the{" "}
                  <a
                    href="https://opendatacommons.org/licenses/odbl/"
                    target="_blank"
                    rel="noreferrer"
                    className="text-sky-200/75 underline underline-offset-2"
                  >
                    ODbL
                  </a>
                  . This is a roads-and-places base map with a farm-centre marker, not satellite imagery or a surveyed farm-boundary overlay.
                </p>
              </>
            )}
          </section>


          <section
            className="rounded-2xl border p-4 sm:p-5"
            style={{
              background: "rgba(4, 20, 9, 0.9)",
              borderColor: "rgba(74, 222, 128, 0.24)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ background: "rgba(96,165,250,0.12)", border: "1px solid rgba(96,165,250,0.25)" }}
                >
                  <CloudSun size={19} className="text-sky-300" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">Farm weather context · Open-Meteo</h2>
                  <p className="mt-1 text-xs text-white/45">Weather grid around the saved farm boundary centre</p>
                </div>
              </div>
              {farmWeather && (
                <span className="rounded-full border border-sky-300/20 bg-sky-400/5 px-2.5 py-1 text-[10px] text-sky-100/80">
                  {farmWeather.location.name}
                </span>
              )}
            </div>

            {!boundarySaved && (
              <p className="mt-4 text-sm text-white/55">
                Save this farm boundary to fetch a location-specific forecast for its centre.
              </p>
            )}
            {boundarySaved && weatherLoading && (
              <p className="mt-4 flex items-center gap-2 text-xs text-white/55">
                <RefreshCw size={13} className="animate-spin" /> Loading farm weather…
              </p>
            )}
            {boundarySaved && weatherError && !weatherLoading && (
              <p className="mt-4 text-xs text-amber-100/75">{weatherError}</p>
            )}

            {farmWeather && (
              <>
                <p className="mt-2 text-[10px] leading-relaxed text-white/45">
                  {farmWeather.provider} forecast · {farmWeather.isStale ? "saved data; live refresh unavailable" : "retrieved " + new Date(farmWeather.fetchedAt).toLocaleString("en-IN")}.
                  {farmWeather.provider === "MET Norway" ? <> Data licensed under <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noreferrer" className="underline">CC BY 4.0</a>; ET₀ and shallow-soil model values are not supplied by this fallback source.</> : ""}
                </p>
                <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
                  {[
                    {
                      label: "Air temperature",
                      value: formatWeatherNumber(farmWeather.current.temperatureC, "°C"),
                      detail: "Current model snapshot",
                      icon: <ThermometerSun size={14} />,
                    },
                    {
                      label: "Relative humidity",
                      value: formatWeatherNumber(farmWeather.current.relativeHumidityPercent, "%"),
                      detail: "Current model snapshot",
                      icon: <Droplets size={14} />,
                    },
                    {
                      label: "Wind speed",
                      value: formatWeatherNumber(farmWeather.current.windSpeedKmh, " km/h"),
                      detail: "10 m above ground",
                      icon: <Wind size={14} />,
                    },
                    {
                      label: "Rain expected",
                      value: formatWeatherNumber(farmWeather.daily[0]?.precipitationMm ?? null, " mm"),
                      detail: "Today · forecast",
                      icon: <CloudSun size={14} />,
                    },
                    {
                      label: "Rain probability",
                      value: formatWeatherNumber(farmWeather.daily[0]?.precipitationProbabilityMax ?? null, "%"),
                      detail: "Today's maximum",
                      icon: <CloudSun size={14} />,
                    },
                    ...(farmWeather.provider === "Open-Meteo"
                      ? [
                          {
                            label: "Reference ET₀",
                            value: formatWeatherNumber(farmWeather.daily[0]?.et0Mm ?? null, " mm"),
                            detail: "FAO reference · daily",
                            icon: <Droplets size={14} />,
                          },
                          {
                            label: "Surface soil temp",
                            value: formatWeatherNumber(farmWeather.soilEstimate.temperature0cmC, "°C"),
                            detail: "Model estimate · 0 cm",
                            icon: <ThermometerSun size={14} />,
                          },
                          {
                            label: "Near-surface soil moisture",
                            value: formatWeatherNumber(farmWeather.soilEstimate.moisture0to1cm, " m³/m³"),
                            detail: "Model estimate · 0–1 cm",
                            icon: <Droplets size={14} />,
                          },
                        ]
                      : []),
                  ].map((metric) => (
                    <div key={metric.label} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
                      <div className="flex items-center gap-1.5 text-sky-200/60">
                        {metric.icon}
                        <p className="text-[10px]">{metric.label}</p>
                      </div>
                      <p className="mt-1 text-base font-bold text-white">{metric.value}</p>
                      <p className="text-[9px] text-white/35">{metric.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="mt-4">
                  <p className="mb-2 text-[10px] font-bold uppercase tracking-[0.14em] text-sky-100/55">
                    5-day weather outlook
                  </p>
                  <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
                    {farmWeather.daily.map((day, index) => (
                      <div key={day.date} className="rounded-xl border border-white/10 bg-black/20 px-3 py-2.5">
                        <p className="text-[10px] font-semibold text-white/55">
                          {index === 0 ? "Today" : new Date(day.date + "T12:00:00").toLocaleDateString("en-IN", { weekday: "short" })}
                        </p>
                        <p className="mt-1 text-sm font-bold text-white">
                          {formatWeatherNumber(day.temperatureMaxC, "°")} / {formatWeatherNumber(day.temperatureMinC, "°")}
                        </p>
                        <p className="mt-1 text-[10px] text-sky-100/65">
                          Rain {formatWeatherNumber(day.precipitationMm, " mm")}
                        </p>
                        <p className="text-[10px] text-white/40">
                          Chance {formatWeatherNumber(day.precipitationProbabilityMax, "%")}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <p className="mt-3 text-[10px] leading-relaxed text-white/40">
                  Weather data by Open-Meteo.com. These are forecast and gridded model values for the boundary centre, not an on-field weather station. Near-surface soil moisture is an estimate for 0–1 cm, not root-zone or SENSOTECH sensor moisture; ET₀ is reference evapotranspiration, not an irrigation prescription. This is contextual weather information, not a satellite image layer.
                </p>
              </>
            )}
          </section>

          <section
            className="rounded-2xl border p-4 sm:p-5"
            style={{
              background: "rgba(4, 20, 9, 0.9)",
              borderColor: "rgba(74, 222, 128, 0.24)",
            }}
          >
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div
                  className="flex h-10 w-10 items-center justify-center rounded-xl"
                  style={{ background: "rgba(74,222,128,0.12)", border: "1px solid rgba(74,222,128,0.25)" }}
                >
                  <Sparkles size={19} className="text-green-300" />
                </div>
                <div>
                  <h2 className="text-base font-black text-white">{SATELLITE_AI_COPY[lang].title}</h2>
                  <p className="mt-1 text-xs text-white/45">{SATELLITE_AI_COPY[lang].subtitle}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void handleSatelliteAI(SATELLITE_AI_COPY[lang].reportPrompt, "report")}
                disabled={!geometry || !boundarySaved || isAskingSatelliteAI || isCreatingSatelliteReport}
                aria-busy={isCreatingSatelliteReport}
                className="sens-primary-button flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-bold transition hover:bg-green-400/10 disabled:cursor-not-allowed disabled:opacity-40"
                style={{ borderColor: "rgba(74,222,128,0.32)", background: "rgba(74,222,128,0.08)" }}
              >
                {isCreatingSatelliteReport ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : (
                  <ClipboardList size={14} />
                )}
                {isCreatingSatelliteReport ? SATELLITE_AI_COPY[lang].creatingReport : SATELLITE_AI_COPY[lang].createReport}
              </button>
            </div>

            {!boundarySaved && (
              <p className="mt-4 rounded-lg border border-amber-300/20 bg-amber-400/5 p-3 text-xs text-amber-100/75">
                {SATELLITE_AI_COPY[lang].saveBoundary}
              </p>
            )}

            {satelliteAIMessages.length > 0 && (
              <div className="mt-4 max-h-96 space-y-3 overflow-y-auto rounded-xl border p-3" style={{ borderColor: "rgba(255,255,255,0.08)", background: "rgba(0,0,0,0.22)" }}>
                {satelliteAIMessages.map((message, index) => (
                  <div
                    key={index}
                    className={
                      message.role === "user"
                        ? "ml-auto max-w-[92%] whitespace-pre-wrap rounded-xl border border-green-300/20 bg-green-400/10 px-3 py-3 text-sm leading-relaxed text-green-50"
                        : "mr-auto max-w-[92%] whitespace-pre-wrap rounded-xl border border-white/10 bg-white/[0.04] px-3 py-3 text-sm leading-relaxed text-white/85"
                    }
                  >
                    {message.content}
                  </div>
                ))}
                {isAskingSatelliteAI && (
                  <div className="mr-auto flex items-center gap-2 rounded-xl bg-white/[0.04] px-3 py-3 text-xs text-green-100/70">
                    <RefreshCw size={13} className="animate-spin" />
                    {SATELLITE_AI_COPY[lang].thinking}
                  </div>
                )}
              </div>
            )}

            <div className="mt-4 flex flex-wrap gap-2">
              {SATELLITE_AI_COPY[lang].prompts.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => void handleSatelliteAI(prompt, "chat")}
                  disabled={!geometry || !boundarySaved || isAskingSatelliteAI || isCreatingSatelliteReport}
                  className="sens-adaptive-touch-target sens-secondary-button sens-secondary-button--pill rounded-full border px-3 py-2 text-left text-[11px] transition disabled:opacity-40"
                  style={{ borderColor: "rgba(74,222,128,0.18)", background: "rgba(74,222,128,0.04)" }}
                >
                  {prompt}
                </button>
              ))}
            </div>

            <form
              className="mt-4 flex items-end gap-2"
              onSubmit={(event) => {
                event.preventDefault();
                void handleSatelliteAI();
              }}
            >
              <textarea
                aria-label={SATELLITE_AI_COPY[lang].inputPlaceholder}
                value={satelliteAIQuestion}
                onChange={(event) => setSatelliteAIQuestion(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Enter" && !event.shiftKey) {
                    event.preventDefault();
                    void handleSatelliteAI();
                  }
                }}
                rows={2}
                maxLength={1500}
                placeholder={SATELLITE_AI_COPY[lang].inputPlaceholder}
                disabled={!geometry || !boundarySaved || isAskingSatelliteAI || isCreatingSatelliteReport}
                className="min-h-[54px] flex-1 resize-y rounded-xl border px-3 py-3 text-sm text-white outline-none placeholder:text-white/30 focus:border-green-400/50 disabled:opacity-50"
                style={{ background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
              />
              <button
                type="submit"
                disabled={!satelliteAIQuestion.trim() || !geometry || !boundarySaved || isAskingSatelliteAI || isCreatingSatelliteReport}
                aria-busy={isAskingSatelliteAI || isCreatingSatelliteReport}
                className="sens-primary-button flex h-[54px] shrink-0 items-center gap-2 rounded-xl px-4 text-xs font-black transition disabled:cursor-not-allowed disabled:opacity-35"
                style={{ background: "linear-gradient(135deg,#16a34a,#4ade80)", color: "#031207" }}
              >
                {isAskingSatelliteAI ? <RefreshCw size={15} className="animate-spin" /> : <Send size={15} />}
                {isAskingSatelliteAI ? SATELLITE_AI_COPY[lang].thinking : SATELLITE_AI_COPY[lang].send}
              </button>
            </form>

            {satelliteAIError && (
              <p className="mt-3 flex items-start gap-2 text-xs text-red-200">
                <AlertCircle size={14} className="mt-0.5 shrink-0" />
                {satelliteAIError}
              </p>
            )}

            {satelliteReport && (
              <div className="mt-5 rounded-xl border p-4" style={{ borderColor: "rgba(74,222,128,0.25)", background: "rgba(74,222,128,0.045)" }}>
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 text-sm font-black text-green-100">
                    <FileJson size={15} />
                    {SATELLITE_AI_COPY[lang].reportTitle}
                  </h3>
                  <button
                    type="button"
                    onClick={handleDownloadSatelliteReport}
                    className="sens-secondary-button sens-secondary-button--compact flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-semibold"
                    style={{ borderColor: "rgba(74,222,128,0.25)" }}
                  >
                    <Download size={13} />
                    {SATELLITE_AI_COPY[lang].downloadReport}
                  </button>
                </div>
                <p className="mb-3 text-[10px] text-white/40">
                  {SATELLITE_AI_COPY[lang].reportReady} · {satelliteReportImages.length}/{satelliteReportRequestedCount || 45} satellite images included · {satelliteReportFrom || dateFrom} – {satelliteReportTo || dateTo}
                </p>
                <div className="whitespace-pre-wrap text-sm leading-relaxed text-white/85">{satelliteReport}</div>

                {satelliteReportImages.length > 0 && (
                  <div className="mt-6 border-t pt-4" style={{ borderColor: "rgba(255,255,255,0.10)" }}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                      <h4 className="text-xs font-black text-green-100">
                        Satellite image evidence · {satelliteReportImages.length} layers
                      </h4>
                      <span className="text-[10px] text-white/40">
                        All retrieved images are attached below the analysis
                      </span>
                    </div>
                    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                      {satelliteReportImages.map((image, index) => (
                        <figure key={image.id} className="overflow-hidden rounded-xl border" style={{ borderColor: "rgba(255,255,255,0.10)", background: "rgba(0,0,0,0.24)" }}>
                          <div className="relative bg-black">
                            <img
                              src={"data:" + image.mimeType + ";base64," + image.data}
                              alt={image.label + " satellite layer"}
                              loading="lazy"
                              decoding="async"
                              className="block h-auto w-full"
                            />
                            {geometry && image.bounds && (
                              <svg viewBox="0 0 1000 1000" preserveAspectRatio="none" className="pointer-events-none absolute inset-0 h-full w-full" role="img" aria-label={"Saved farm boundary on " + image.label}>
                                {getBoundaryOverlayPoints(geometry, image.bounds).map((points, pointIndex) => (
                                  <polygon key={pointIndex} points={points} fill="rgba(248, 45, 65, 0.10)" stroke="#ff334f" strokeWidth="4" strokeDasharray="12 8" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
                                ))}
                              </svg>
                            )}
                          </div>
                          <figcaption className="p-3">
                            <p className="text-xs font-bold text-green-100">{index + 1}. {image.label}</p>
                            <p className="mt-1 text-[10px] text-white/50">{image.source} · {image.resolution}</p>
                            <p className="mt-1 text-[10px] text-white/40">{image.observation}</p>
                            <p className="mt-2 text-[10px] leading-relaxed text-white/65">{image.meaning}</p>
                            <p className="mt-1 text-[10px] leading-relaxed text-amber-100/50">{image.limitation}</p>
                            {!image.bounds && (
                              <p className="mt-2 text-[9px] text-amber-100/55">Tile browse preview — exact farm-boundary overlay is not available for this image.</p>
                            )}
                          </figcaption>
                        </figure>
                      ))}
                    </div>
                  </div>
                )}

                {satelliteReportUnavailableLayers.length > 0 && (
                  <p className="mt-4 rounded-lg border p-3 text-[10px] leading-relaxed text-amber-100/70" style={{ borderColor: "rgba(251,191,36,0.16)", background: "rgba(251,191,36,0.04)" }}>
                    {satelliteReportUnavailableLayers.length} layers could not return a usable image for this date/area and were not sent to AI: {satelliteReportUnavailableLayers.join(", ")}.
                  </p>
                )}
                {!satelliteReportContextSaved && (
                  <p className="mt-3 text-[10px] text-amber-100/65">
                    This report is available in the current session, but it could not be saved for future Farm Advisor sessions. Follow-up questions in this session still use this report.
                  </p>
                )}
              </div>
            )}

            <p className="mt-4 flex items-start gap-2 text-[10px] leading-relaxed text-white/35">
              <MessageCircle size={12} className="mt-0.5 shrink-0" />
              AI observations are field-scale guidance only. Satellite imagery cannot confirm an individual plant problem, pest, or disease; verify recommendations with field scouting and soil measurements.
            </p>
          </section>

          <p className="text-center text-[10px] text-white/30">
            {satelliteMode === "nasa-gibs" ? "NASA GIBS requested date: " + dateTo + ". The service may snap to the nearest available acquisition date." : "Contains modified Copernicus Sentinel data. Image availability depends on acquisition dates and cloud cover; the selected period is not a guaranteed capture date."}
          </p>
          {satelliteMode === "nasa-gibs" && (
            <p className="text-center text-[10px] text-white/30">
              We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).
            </p>
          )}
        </div>
      </div>
    </main>
  );
}
