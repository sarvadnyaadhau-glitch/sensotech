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
type SatelliteLayer = "true-color" | "ndvi";
type ProviderStatus = "checking" | "connected" | "needs-credentials" | "unavailable";

interface SatelliteViewProps {
  currentFarmName: string;
  farmId: string;
  userId: string;
  onBack: () => void;
  onMenuNavigate: (destination: SidebarDestination) => void;
}

const STORAGE_PREFIX = "sensotech:satellite-boundary:v1:";

function localDateValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return year + "-" + month + "-" + day;
}

function closeRing(points: Position[]): Position[] {
  if (points.length < 3) return points;
  const first = points[0];
  const last = points[points.length - 1];
  if (first[0] === last[0] && first[1] === last[1]) return points;
  return [...points, [first[0], first[1]]];
}

function isValidPosition(value: unknown): value is Position {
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

function normalizeGeometry(value: unknown): SatelliteGeometry | null {
  if (!value || typeof value !== "object") return null;
  const root = value as Record<string, unknown>;
  let candidate: Record<string, unknown> | null = root;

  if (root.type === "Feature") {
    candidate =
      root.geometry && typeof root.geometry === "object"
        ? (root.geometry as Record<string, unknown>)
        : null;
  } else if (root.type === "FeatureCollection" && Array.isArray(root.features)) {
    const feature = root.features.find((item) => {
      if (!item || typeof item !== "object") return false;
      const geometry = (item as Record<string, unknown>).geometry;
      if (!geometry || typeof geometry !== "object") return false;
      const type = (geometry as Record<string, unknown>).type;
      return type === "Polygon" || type === "MultiPolygon";
    });
    candidate =
      feature && typeof feature === "object"
        ? ((feature as Record<string, unknown>).geometry as Record<string, unknown>)
        : null;
  }

  if (!candidate || !Array.isArray(candidate.coordinates)) return null;

  const normalizeRing = (ring: unknown): Position[] | null => {
    if (!Array.isArray(ring) || ring.length < 3 || !ring.every(isValidPosition)) {
      return null;
    }
    const closed = closeRing(ring.map((point) => [point[0], point[1]]));
    return closed.length >= 4 ? closed : null;
  };

  if (candidate.type === "Polygon") {
    const rings = candidate.coordinates.map(normalizeRing);
    if (rings.length === 0 || rings.some((ring) => ring === null)) return null;
    return { type: "Polygon", coordinates: rings as Position[][] };
  }

  if (candidate.type === "MultiPolygon") {
    const polygons = candidate.coordinates.map((polygon) => {
      if (!Array.isArray(polygon)) return null;
      const rings = polygon.map(normalizeRing);
      if (rings.length === 0 || rings.some((ring) => ring === null)) return null;
      return rings as Position[][];
    });
    if (polygons.length === 0 || polygons.some((polygon) => polygon === null)) {
      return null;
    }
    return { type: "MultiPolygon", coordinates: polygons as Position[][][] };
  }

  return null;
}

function parseBoundaryFile(text: string, filename: string): SatelliteGeometry {
  const extension = filename.toLowerCase().split(".").pop();

  if (extension === "kml" || text.trimStart().startsWith("<")) {
    const document = new DOMParser().parseFromString(text, "application/xml");
    if (document.getElementsByTagName("parsererror").length > 0) {
      throw new Error("This KML file could not be read. Check that the file is valid.");
    }
    const coordinateNodes = Array.from(document.getElementsByTagName("coordinates"));
    if (coordinateNodes.length === 0) {
      throw new Error("No KML boundary coordinates were found in this file.");
    }
    const rawPoints = (coordinateNodes[0].textContent || "").trim().split(/\s+/);
    const points = rawPoints
      .map((entry) => {
        const values = entry.split(",");
        return [Number(values[0]), Number(values[1])] as Position;
      })
      .filter((point) => isValidPosition(point));

    const geometry = normalizeGeometry({
      type: "Polygon",
      coordinates: [points],
    });
    if (!geometry || geometry.type !== "Polygon") {
      throw new Error("The KML file must contain at least three valid boundary points.");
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
    throw new Error("GeoJSON must contain a Polygon or MultiPolygon with valid longitude/latitude coordinates.");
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
    throw new Error("Enter at least three valid boundary points.");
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

function countBoundaryPoints(geometry: SatelliteGeometry): number {
  return getRings(geometry).reduce((total, ring) => total + Math.max(0, ring.length - 1), 0);
}

function geometryToCoordinateText(geometry: SatelliteGeometry): string {
  const firstRing = getRings(geometry)[0] || [];
  const points = firstRing.slice(0, -1);
  return points
    .map((point) => point[1] + ", " + point[0])
    .join("\n");
}

export default function SatelliteView({
  currentFarmName,
  farmId,
  userId,
  onBack,
  onMenuNavigate,
}: SatelliteViewProps) {
  const storageKey = STORAGE_PREFIX + encodeURIComponent(userId) + ":" + farmId;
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
  const [providerStatus, setProviderStatus] = useState<ProviderStatus>("checking");
  const [providerMessage, setProviderMessage] = useState("");
  const [layer, setLayer] = useState<SatelliteLayer>("true-color");
  const [dateFrom, setDateFrom] = useState(localDateValue(thirtyDaysAgo));
  const [dateTo, setDateTo] = useState(localDateValue(today));
  const [isLoadingImage, setIsLoadingImage] = useState(false);
  const [imageryUrl, setImageryUrl] = useState<string | null>(null);
  const [imageryRange, setImageryRange] = useState("");
  const [imagerySource, setImagerySource] = useState("");
  const [imageryError, setImageryError] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      if (saved) {
        const parsed = JSON.parse(saved) as { geometry?: unknown; filename?: string };
        const restored = normalizeGeometry(parsed.geometry);
        if (restored) {
          setGeometry(restored);
          setCoordinateText(geometryToCoordinateText(restored));
          setFileName(parsed.filename || "Saved farm boundary");
          setBoundarySaved(true);
        }
      }
    } catch {
      setBoundaryError("The saved boundary could not be loaded. Import it again to continue.");
    }
  }, [storageKey]);

  useEffect(() => {
    let active = true;
    setProviderStatus("checking");
    apiFetch("/satellite/status")
      .then(async (response) => {
        if (!response.ok) throw new Error("Satellite API status is unavailable.");
        return (await response.json()) as {
          configured?: boolean;
          provider?: string;
          collection?: string;
        };
      })
      .then((status) => {
        if (!active) return;
        setProviderStatus(status.configured ? "connected" : "needs-credentials");
        setProviderMessage(
          status.configured
            ? (status.provider || "Copernicus Data Space Ecosystem") +
                " · " +
                (status.collection || "Sentinel-2 L2A")
            : "Copernicus credentials are not configured on the API server yet.",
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
      if (countBoundaryPoints(imported) > 5000) {
        throw new Error("This boundary has more than 5,000 points. Simplify it before importing.");
      }
      setGeometry(imported);
      setCoordinateText(geometryToCoordinateText(imported));
      setFileName(file.name);
      setBoundarySaved(false);
      setImageryUrl(null);
      setImageryError(null);
    } catch (error) {
      setBoundaryError(error instanceof Error ? error.message : "The boundary file could not be imported.");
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
      setBoundaryError(error instanceof Error ? error.message : "Coordinates could not be used.");
    }
  };

  const handleSaveBoundary = () => {
    if (!geometry) return;
    try {
      localStorage.setItem(
        storageKey,
        JSON.stringify({ geometry, filename: fileName || "Farm boundary" }),
      );
      setBoundarySaved(true);
      setBoundaryError(null);
    } catch {
      setBoundaryError("Could not save this boundary in the browser. Try a smaller GeoJSON/KML file.");
    }
  };

  const handleRemoveBoundary = () => {
    try {
      localStorage.removeItem(storageKey);
    } catch {
      // The boundary is still cleared from the current screen.
    }
    setGeometry(null);
    setCoordinateText("");
    setFileName("");
    setBoundarySaved(false);
    setImageryUrl(null);
    setImageryError(null);
  };

  const handleGenerateImagery = async () => {
    if (!geometry) return;
    setIsLoadingImage(true);
    setImageryError(null);

    try {
      const response = await apiFetch("/satellite/preview", {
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
      if (!contentType.includes("image/")) {
        throw new Error("Satellite service returned an unexpected file type.");
      }

      const blob = await response.blob();
      if (!blob.size) throw new Error("Satellite service returned an empty image.");

      const nextUrl = URL.createObjectURL(blob);
      setImageryUrl(nextUrl);
      setImageryRange(dateFrom + " to " + dateTo);
      setImagerySource(response.headers.get("x-satellite-source") || "Copernicus Sentinel-2 L2A");
    } catch (error) {
      setImageryError(error instanceof Error ? error.message : "Satellite imagery is unavailable.");
    } finally {
      setIsLoadingImage(false);
    }
  };

  const outlinePoints = geometry ? getOutlinePoints(geometry) : [];
  const boundaryPointCount = geometry ? countBoundaryPoints(geometry) : 0;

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
                <h2 className="text-lg font-bold text-white">Copernicus Sentinel-2</h2>
                <p className="mt-1 max-w-2xl text-sm text-white/55">
                  True-colour satellite imagery and a vegetation greenness (NDVI) layer for the selected farm boundary.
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
                    onClick={handleRemoveBoundary}
                    className="flex items-center gap-1 rounded-lg px-2 py-2 text-xs text-red-200/70 hover:bg-red-400/10"
                  >
                    <Trash2 size={14} />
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
                <span className="mt-1 text-xs text-white/45">.kml, .geojson or .json · Polygon / MultiPolygon</span>
                <input
                  type="file"
                  accept=".kml,.geojson,.json,application/geo+json,application/json"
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
                placeholder={"Latitude, longitude — one corner per line\n19.0760, 72.8777\n19.0765, 72.8782\n19.0758, 72.8788"}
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
                      {boundarySaved ? "Saved in this browser" : "Not saved yet"}
                    </span>
                    <button
                      type="button"
                      onClick={handleSaveBoundary}
                      className="rounded-lg px-3 py-2 text-xs font-bold text-[#041208]"
                      style={{ background: "linear-gradient(135deg,#4ade80,#86efac)" }}
                    >
                      {boundarySaved ? "Save again" : "Save boundary"}
                    </button>
                  </div>
                  <p className="mt-2 text-[10px] leading-relaxed text-white/35">
                    The boundary is currently stored on this device only. Cloud sync across devices is not connected yet.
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
                Select a layer and date range. The service searches Sentinel-2 L2A scenes and mosaics the least-cloudy available data in that period.
              </p>

              <div className="mt-4 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setLayer("true-color")}
                  className="rounded-xl border p-3 text-left transition"
                  style={{
                    borderColor: layer === "true-color" ? "rgba(74,222,128,0.55)" : "rgba(255,255,255,0.1)",
                    background: layer === "true-color" ? "rgba(74,222,128,0.1)" : "rgba(0,0,0,0.18)",
                  }}
                >
                  <ImageIcon size={18} className="mb-2 text-green-300" />
                  <span className="block text-xs font-bold text-white">True colour</span>
                  <span className="text-[10px] text-white/40">Natural RGB view</span>
                </button>
                <button
                  type="button"
                  onClick={() => setLayer("ndvi")}
                  className="rounded-xl border p-3 text-left transition"
                  style={{
                    borderColor: layer === "ndvi" ? "rgba(74,222,128,0.55)" : "rgba(255,255,255,0.1)",
                    background: layer === "ndvi" ? "rgba(74,222,128,0.1)" : "rgba(0,0,0,0.18)",
                  }}
                >
                  <Leaf size={18} className="mb-2 text-green-300" />
                  <span className="block text-xs font-bold text-white">NDVI</span>
                  <span className="text-[10px] text-white/40">Vegetation greenness</span>
                </button>
              </div>

              <div className="mt-4 grid grid-cols-2 gap-3">
                <label className="block text-xs text-white/55">
                  From
                  <input
                    type="date"
                    value={dateFrom}
                    max={dateTo}
                    onChange={(event) => setDateFrom(event.target.value)}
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
                    onChange={(event) => setDateTo(event.target.value)}
                    className="mt-1 w-full rounded-lg border px-2 py-2 text-xs text-white"
                    style={{ colorScheme: "dark", background: "rgba(0,0,0,0.24)", borderColor: "rgba(255,255,255,0.12)" }}
                  />
                </label>
              </div>

              <button
                type="button"
                onClick={() => void handleGenerateImagery()}
                disabled={!geometry || providerStatus !== "connected" || isLoadingImage || !dateFrom || !dateTo}
                className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black transition disabled:cursor-not-allowed disabled:opacity-35"
                style={{ background: "linear-gradient(135deg,#16a34a,#4ade80)", color: "#031207" }}
              >
                {isLoadingImage ? <RefreshCw size={16} className="animate-spin" /> : <Satellite size={16} />}
                {isLoadingImage ? "Processing satellite data…" : "Generate satellite view"}
              </button>

              {!geometry && (
                <p className="mt-2 text-xs text-amber-100/60">Add and save this farm's boundary to enable satellite processing.</p>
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
                    alt={layer === "ndvi" ? "Sentinel-2 NDVI vegetation greenness image" : "Sentinel-2 true-colour satellite image"}
                    className="block w-full bg-black object-contain"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 p-3" style={{ background: "rgba(0,0,0,0.3)" }}>
                    <div>
                      <p className="text-xs font-bold text-green-100">{layer === "ndvi" ? "NDVI layer" : "True-colour layer"}</p>
                      <p className="text-[10px] text-white/45">{imagerySource} · {imageryRange}</p>
                    </div>
                    <span className="rounded-full px-2 py-1 text-[9px] font-semibold text-green-200" style={{ background: "rgba(74,222,128,0.1)" }}>
                      Satellite result
                    </span>
                  </div>
                </div>
              )}
              {layer === "ndvi" && (
                <div className="mt-3 rounded-lg p-3" style={{ background: "rgba(74,222,128,0.05)" }}>
                  <p className="text-xs font-semibold text-green-100">How to read NDVI</p>
                  <p className="mt-1 text-[10px] leading-relaxed text-white/50">
                    NDVI indicates vegetation greenness, not a direct measurement of nutrients, disease, or yield. Cloud and shadow masking can leave transparent areas.
                  </p>
                </div>
              )}
            </section>
          </div>

          <p className="text-center text-[10px] text-white/30">
            Satellite observations depend on acquisition availability and cloud cover. Do not treat an image date range as a guaranteed capture date.
          </p>
        </div>
      </div>
    </main>
  );
}
