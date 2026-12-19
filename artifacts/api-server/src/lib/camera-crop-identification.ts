export type CropIdentificationConfidence = "provided" | "high" | "medium" | "low";
export type CropIdentificationSource = "farmer" | "image";

export type CameraCropIdentification = {
  cropName: string;
  scientificName: string;
  confidence: CropIdentificationConfidence;
  source: CropIdentificationSource;
  visibleEvidence: string;
  alternatives: string[];
};

function clean(value: unknown, limit: number): string {
  return typeof value === "string" ? value.replace(/[\u0000-\u001f\u007f]/g, " ").replace(/\s+/g, " ").trim().slice(0, limit) : "";
}

function usableCropName(value: unknown): string {
  const name = clean(value, 100);
  const normalized = name.toLowerCase();
  if (!name || ["unknown", "not sure", "unclear", "unidentified", "cannot identify", "can't identify", "not identifiable", "none", "n/a"].includes(normalized)) {
    return "";
  }
  return name;
}

export function normalizeImageCropIdentification(value: unknown): CameraCropIdentification {
  const raw = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  const candidateCropName = usableCropName(raw.cropName ?? raw.commonName);
  const requestedConfidence = clean(raw.confidence, 20).toLowerCase();
  const confidence = candidateCropName && ["high", "medium", "low"].includes(requestedConfidence)
    ? requestedConfidence as "high" | "medium" | "low"
    : "low";
  // Low-confidence names are suppressed instead of being displayed as guesses.
  const cropName = confidence === "low" ? "" : candidateCropName;
  const alternatives = confidence !== "low" && Array.isArray(raw.alternatives)
    ? raw.alternatives.map((item) => usableCropName(item)).filter(Boolean).filter((item) => item !== cropName).slice(0, 3)
    : [];

  return {
    cropName,
    scientificName: clean(raw.scientificName, 120),
    confidence,
    source: "image",
    visibleEvidence: clean(raw.visibleEvidence, 320),
    alternatives,
  };
}

export function farmerProvidedCropIdentification(cropName: string): CameraCropIdentification {
  return {
    cropName: clean(cropName, 100),
    scientificName: "",
    confidence: "provided",
    source: "farmer",
    visibleEvidence: "",
    alternatives: [],
  };
}

/**
 * Only farmer-confirmed or high-confidence visual identification may activate
 * crop-specific public surveillance and IPM matching.
 */
export function cropNameForOfficialEvidence(identification: CameraCropIdentification): string {
  return identification.source === "farmer" || identification.confidence === "high"
    ? identification.cropName
    : "";
}
