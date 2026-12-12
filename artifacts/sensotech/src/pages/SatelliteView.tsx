import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  ExternalLink,
  FileJson,
  Image as ImageIcon,
  Leaf,
  MapPin,
  RefreshCw,
  Satellite,
  Trash2,
  Upload,
} from "lucide-react";
import AppSidebar, { type SidebarDestination } from "@/components/AppSidebar";
import { apiFetch } from "@/lib/api-url";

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
type ProviderStatus = "checking" | "connected" | "needs-credentials" | "unavailable";

interface SatelliteViewProps {
  currentFarmName: string;
  farmId: string;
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

function geometryToCoordinateText(geometry: SatelliteGeometry): string {
  const firstRing = getRings(geometry)[0] || [];
  return firstRing
    .slice(0, -1)
    .map((point) => point[1] + ", " + point[0])
    .join("\n");
}

export default function SatelliteView({
  currentFarmName,
  farmId,
  onBack,
  onMenuNavigate,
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
  const [satelliteMode, setSatelliteMode] = useState<"sentinel-2" | "sentinel-1">("sentinel-2");
  const [sentinel1Layer, setSentinel1Layer] = useState<Sentinel1Layer>("vv-backscatter");
  const [layer, setLayer] = useState<SatelliteLayer>("true-color");
  const [dateFrom, setDateFrom] = useState(localDateValue(thirtyDaysAgo));
  const [dateTo, setDateTo] = useState(localDateValue(today));
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [imageryUrl, setImageryUrl] = useState<string | null>(null);
  const [imageryRange, setImageryRange] = useState("");
  const [imagerySource, setImagerySource] = useState("");
  const [imageryError, setImageryError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setIsLoadingBoundary(true);
    setBoundaryError(null);
    setGeometry(null);
    setCoordinateText("");
    setFileName("");
    setBoundarySaved(false);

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
          from: dateFrom,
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

  const selectedLayer = SATELLITE_LAYERS.find((item) => item.id === layer) ?? SATELLITE_LAYERS[0];
  const selectedSentinel1Layer =
    SENTINEL1_LAYERS.find((item) => item.id === sentinel1Layer) ?? SENTINEL1_LAYERS[0];
  const outlinePoints = geometry ? getOutlinePoints(geometry) : [];
  const boundaryPointCount = geometry ? geometryPointCount(geometry) : 0;
  const imageryCanBeGenerated =
    Boolean(geometry && boundarySaved) &&
    providerStatus === "connected" &&
    !isLoadingBoundary &&
    !isLoadingImage &&
    Boolean(dateFrom && dateTo);

  return (
    <main
      className="relative min-h-screen overflow-hidden"
      style={{
        background:
          "radial-gradient(ellipse at top, rgba(20, 83, 45, 0.35), transparent 55%), #020a04",
      }}
    >
      <div className="relative z-10 flex min-h-screen flex-col">
        <header
          className="flex items-center gap-3 border-b px-4 py-4"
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

        <div className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-5 px-4 py-5 pb-10 sm:px-6">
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
                <h2 className="text-lg font-bold text-white">Copernicus Sentinel-2 + Sentinel-1</h2>
                <p className="mt-1 max-w-2xl text-sm text-white/55">
                  Sentinel-2 optical crop indices and Sentinel-1 all-weather radar backscatter views for the selected farm boundary.
                </p>
              </div>
              <div
                className="flex items-center gap-2 rounded-full px-3 py-2 text-xs font-semibold"
                style={{
                  background:
                    providerStatus === "connected"
                      ? "rgba(34,197,94,0.12)"
                      : "rgba(250,204,21,0.09)",
                  border:
                    providerStatus === "connected"
                      ? "1px solid rgba(74,222,128,0.3)"
                      : "1px solid rgba(250,204,21,0.22)",
                  color: providerStatus === "connected" ? "#86efac" : "#fde68a",
                }}
              >
                {providerStatus === "checking" ? (
                  <RefreshCw size={14} className="animate-spin" />
                ) : providerStatus === "connected" ? (
                  <CheckCircle2 size={14} />
                ) : (
                  <AlertCircle size={14} />
                )}
                {providerStatus === "checking"
                  ? "Checking connection"
                  : providerStatus === "connected"
                    ? "Provider connected"
                    : providerStatus === "unavailable"
                      ? "API unavailable"
                      : "Setup required"}
              </div>
            </div>
            {providerMessage && <p className="mt-3 text-xs text-white/45">{providerMessage}</p>}
          </section>

          {providerStatus === "needs-credentials" && (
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
                {geometry && (
                  <button
                    type="button"
                    onClick={() => void handleRemoveBoundary()}
                    disabled={isDeletingBoundary || isLoadingBoundary}
                    className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs text-red-200/70 hover:bg-red-400/10 disabled:opacity-40"
                  >
                    {isDeletingBoundary ? <RefreshCw size={14} className="animate-spin" /> : <Trash2 size={14} />}
                    Clear
                  </button>
                )}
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
                className="mt-2 rounded-lg border px-3 py-2 text-xs font-semibold text-green-200 hover:bg-green-400/10"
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
                Choose an optical Sentinel-2 layer or a radar Sentinel-1 product, then select a date range. Each satellite uses its own processing pipeline.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setSatelliteMode("sentinel-2");
                    setImageryUrl(null);
                    setImageryError(null);
                  }}
                  aria-pressed={satelliteMode === "sentinel-2"}
                  className="rounded-xl border px-3 py-3 text-xs font-bold transition"
                  style={{
                    borderColor: satelliteMode === "sentinel-2" ? "rgba(74,222,128,0.65)" : "rgba(255,255,255,0.12)",
                    background: satelliteMode === "sentinel-2" ? "rgba(74,222,128,0.12)" : "rgba(0,0,0,0.18)",
                    color: satelliteMode === "sentinel-2" ? "#bbf7d0" : "rgba(255,255,255,0.62)",
                  }}
                >
                  Sentinel-2 · Optical
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setSatelliteMode("sentinel-1");
                    setImageryUrl(null);
                    setImageryError(null);
                  }}
                  aria-pressed={satelliteMode === "sentinel-1"}
                  className="rounded-xl border px-3 py-3 text-xs font-bold transition"
                  style={{
                    borderColor: satelliteMode === "sentinel-1" ? "rgba(74,222,128,0.65)" : "rgba(255,255,255,0.12)",
                    background: satelliteMode === "sentinel-1" ? "rgba(74,222,128,0.12)" : "rgba(0,0,0,0.18)",
                    color: satelliteMode === "sentinel-1" ? "#bbf7d0" : "rgba(255,255,255,0.62)",
                  }}
                >
                  Sentinel-1 · Radar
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
                          <button
                            key={option.id}
                            type="button"
                            onClick={() => {
                              setLayer(option.id);
                              setImageryUrl(null);
                              setImageryError(null);
                            }}
                            aria-pressed={active}
                            title={option.note}
                            className="rounded-xl border p-3 text-left transition"
                            style={{
                              borderColor: active ? "rgba(74,222,128,0.6)" : "rgba(255,255,255,0.1)",
                              background: active ? "rgba(74,222,128,0.1)" : "rgba(0,0,0,0.18)",
                            }}
                          >
                            <span className="block text-xs font-bold text-white">{option.label}</span>
                            <span className="mt-1 block text-[10px] leading-relaxed text-white/45">{option.description}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>


) : (
  <div className="mt-4 space-y-3">
    <p className="text-[10px] font-bold uppercase tracking-[0.15em] text-green-200/65">Sentinel-1 radar products</p>
    <div className="grid grid-cols-2 gap-2 sm:grid-cols-2">
      {SENTINEL1_LAYERS.map((option) => {
        const active = sentinel1Layer === option.id;
        return (
          <button
            key={option.id}
            type="button"
            onClick={() => {
              setSentinel1Layer(option.id);
              setImageryUrl(null);
              setImageryError(null);
            }}
            aria-pressed={active}
            title={option.note}
            className="rounded-xl border p-3 text-left transition"
            style={{
              borderColor: active ? "rgba(74,222,128,0.6)" : "rgba(255,255,255,0.1)",
              background: active ? "rgba(74,222,128,0.1)" : "rgba(0,0,0,0.18)",
            }}
          >
            <span className="block text-xs font-bold text-white">{option.label}</span>
            <span className="mt-1 block text-[10px] leading-relaxed text-white/45">{option.description}</span>
          </button>
        );
      })}
    </div>
  </div>
)}

              <div className="mt-3 rounded-lg border p-3" style={{ borderColor: "rgba(74,222,128,0.16)", background: "rgba(74,222,128,0.04)" }}>
                <p className="text-xs font-semibold text-green-100">About {satelliteMode === "sentinel-2" ? selectedLayer.label : selectedSentinel1Layer.label}</p>
                <p className="mt-1 text-[10px] leading-relaxed text-white/55">{satelliteMode === "sentinel-2" ? selectedLayer.note : selectedSentinel1Layer.note}</p>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block text-xs text-white/55">
                  From
                  <input
                    type="date"
                    value={dateFrom}
                    max={dateTo}
                    onChange={(event) => {
                      setDateFrom(event.target.value);
                      setImageryUrl(null);
                      setImageryError(null);
                    }}
                    className="mt-1 w-full rounded-lg border px-2 py-2 text-xs text-white"
                    style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
                  />
                </label>
                <label className="block text-xs text-white/55">
                  To
                  <input
                    type="date"
                    value={dateTo}
                    min={dateFrom}
                    max={localDateValue(today)}
                    onChange={(event) => {
                      setDateTo(event.target.value);
                      setImageryUrl(null);
                      setImageryError(null);
                    }}
                    className="mt-1 w-full rounded-lg border px-2 py-2 text-xs text-white"
                    style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void (satelliteMode === "sentinel-2" ? handleGenerateImagery() : handleGenerateSentinel1Imagery())}
                disabled={!imageryCanBeGenerated}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-35"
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
                  <img
                    src={imageryUrl}
                    alt={`${satelliteMode === "sentinel-2" ? selectedLayer.label : selectedSentinel1Layer.label} satellite analysis of ${currentFarmName}`}
                    className="block w-full bg-black object-contain"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3" style={{ background: "rgba(0,0,0,0.3)" }}>
                    <div>
                      <p className="text-xs font-bold text-green-100">{(satelliteMode === "sentinel-2" ? selectedLayer.label : selectedSentinel1Layer.label) + " layer"}</p>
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

          <p className="text-center text-[10px] text-white/30">
            Contains modified Copernicus Sentinel data. Image availability depends on acquisition dates and cloud cover; the selected period is not a guaranteed capture date.
          </p>
        </div>
      </div>
    </main>
  );
}
