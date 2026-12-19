import { clerkClient, getAuth } from "@clerk/express";
import { Router } from "express";
import { randomUUID } from "node:crypto";
import { MAX_PRIVATE_METADATA_BYTES, serializedMetadataBytes } from "../lib/satellite-geometry";
import { ai, isAIConfigured } from "@workspace/integrations-gemini-ai";

const router = Router();
const MAX_IMAGES = 5;
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const MAX_TOTAL_BYTES = 8 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const FARM_IDS = new Set(["mauli", "sarvadnya", "kranti", "mauli-training"]);
const OWNER_EMAILS = new Set(["sarvadnyaadhau@gmail.com", "vanshalmadhau@gmail.com"]);
const LANGUAGES: Record<string, string> = { en: "simple English", hi: "simple Hindi", mr: "simple Marathi" };

const CAMERA_SCAN_HISTORY_KEY = "sensotechCameraScanHistoryV1";
const MAX_CAMERA_SCAN_HISTORY_PER_FARM = 5;

type CameraDiagnosis = {
  summary: string;
  cropAssessment: string;
  possibleIssues: Array<{
    name: string;
    likelihood: "likely" | "possible" | "uncertain";
    confidence: "high" | "medium" | "low";
    visibleSigns: string;
    whatToCheck: string;
  }>;
  severity: "low" | "moderate" | "high" | "urgent" | "uncertain";
  nextSteps: string[];
  treatmentGuidance: string[];
  prevention: string[];
  needMorePhotos: boolean;
  photoTips: string[];
};

type SavedCameraScan = {
  id: string;
  farmId: string;
  farmName: string;
  cropType: string;
  cropStage: string;
  generatedAt: string;
  imageCount: number;
  diagnosis: CameraDiagnosis;
};

function compactCameraDiagnosis(diagnosis: CameraDiagnosis, level: number): CameraDiagnosis {
  const summaryLimit = [420, 240, 120][level] ?? 120;
  const detailLimit = [180, 120, 70][level] ?? 70;
  const itemLimit = level === 0 ? 2 : 1;
  return {
    summary: diagnosis.summary.slice(0, summaryLimit),
    cropAssessment: diagnosis.cropAssessment.slice(0, detailLimit),
    possibleIssues: diagnosis.possibleIssues.slice(0, itemLimit).map((issue) => ({
      ...issue,
      name: issue.name.slice(0, 90),
      visibleSigns: issue.visibleSigns.slice(0, detailLimit),
      whatToCheck: issue.whatToCheck.slice(0, detailLimit),
    })),
    severity: diagnosis.severity,
    nextSteps: diagnosis.nextSteps.slice(0, itemLimit).map((item) => item.slice(0, detailLimit)),
    treatmentGuidance: diagnosis.treatmentGuidance.slice(0, itemLimit).map((item) => item.slice(0, detailLimit)),
    prevention: diagnosis.prevention.slice(0, itemLimit).map((item) => item.slice(0, detailLimit)),
    needMorePhotos: diagnosis.needMorePhotos,
    photoTips: diagnosis.photoTips.slice(0, itemLimit).map((item) => item.slice(0, detailLimit)),
  };
}

async function saveCameraScanHistory(userId: string, scan: SavedCameraScan): Promise<boolean> {
  try {
    const user = await clerkClient.users.getUser(userId);
    const privateMetadata = (user.privateMetadata ?? {}) as Record<string, unknown>;
    const rawHistory = privateMetadata[CAMERA_SCAN_HISTORY_KEY];
    const historyMap =
      rawHistory && typeof rawHistory === "object" && !Array.isArray(rawHistory)
        ? rawHistory as Record<string, unknown>
        : {};
    const oldFarmHistory = Array.isArray(historyMap[scan.farmId])
      ? (historyMap[scan.farmId] as unknown[]).filter((item) =>
          !!item && typeof item === "object" &&
          (item as Record<string, unknown>).id !== scan.id,
        )
      : [];

    for (let level = 0; level < 3; level += 1) {
      const candidateScan = {
        ...scan,
        diagnosis: compactCameraDiagnosis(scan.diagnosis, level),
      };
      for (const keepCount of [MAX_CAMERA_SCAN_HISTORY_PER_FARM, 4, 3, 2, 1]) {
        const nextHistory = [candidateScan, ...oldFarmHistory].slice(0, keepCount);
        const nextMetadata = {
          ...privateMetadata,
          [CAMERA_SCAN_HISTORY_KEY]: {
            ...historyMap,
            [scan.farmId]: nextHistory,
          },
        };
        if (serializedMetadataBytes(nextMetadata) > MAX_PRIVATE_METADATA_BYTES) continue;
        await clerkClient.users.updateUserMetadata(userId, {
          privateMetadata: nextMetadata,
        });
        return true;
      }
    }
    return false;
  } catch {
    return false;
  }
}

function readSavedCameraScan(value: unknown, farmId: string): SavedCameraScan | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const item = value as Record<string, unknown>;
  const rawDiagnosis = item.diagnosis;
  if (
    typeof item.id !== "string" ||
    typeof item.generatedAt !== "string" ||
    !Number.isFinite(Date.parse(item.generatedAt)) ||
    !rawDiagnosis || typeof rawDiagnosis !== "object" || Array.isArray(rawDiagnosis)
  ) return null;

  const raw = rawDiagnosis as Record<string, unknown>;
  const severity = clean(raw.severity, 20);
  const possibleIssues = Array.isArray(raw.possibleIssues)
    ? raw.possibleIssues.slice(0, 3).map((entry) => {
        const issue = entry && typeof entry === "object" && !Array.isArray(entry)
          ? entry as Record<string, unknown>
          : {};
        const likelihood = clean(issue.likelihood, 20);
        const confidence = clean(issue.confidence, 20);
        return {
          name: clean(issue.name, 140) || "Unclear condition",
          likelihood: (["likely", "possible", "uncertain"].includes(likelihood) ? likelihood : "uncertain") as "likely" | "possible" | "uncertain",
          confidence: (["high", "medium", "low"].includes(confidence) ? confidence : "low") as "high" | "medium" | "low",
          visibleSigns: clean(issue.visibleSigns, 360),
          whatToCheck: clean(issue.whatToCheck, 360),
        };
      })
    : [];

  const safeList = (input: unknown, limit = 4) =>
    Array.isArray(input)
      ? input.filter((entry): entry is string => typeof entry === "string")
          .map((entry) => entry.trim().slice(0, 360)).filter(Boolean).slice(0, limit)
      : [];

  return {
    id: item.id.slice(0, 80),
    farmId,
    farmName: clean(item.farmName, 120) || "Selected farm",
    cropType: clean(item.cropType, 100),
    cropStage: clean(item.cropStage, 80),
    generatedAt: item.generatedAt,
    imageCount: Math.max(1, Math.min(5, Number(item.imageCount) || 1)),
    diagnosis: {
      summary: clean(raw.summary, 900),
      cropAssessment: clean(raw.cropAssessment, 500),
      possibleIssues,
      severity: (["low", "moderate", "high", "urgent", "uncertain"].includes(severity) ? severity : "uncertain") as CameraDiagnosis["severity"],
      nextSteps: safeList(raw.nextSteps),
      treatmentGuidance: safeList(raw.treatmentGuidance),
      prevention: safeList(raw.prevention),
      needMorePhotos: raw.needMorePhotos === true,
      photoTips: safeList(raw.photoTips, 3),
    },
  };
}


async function canAccessFarm(userId: string, farmId: string): Promise<boolean> {
  if (!FARM_IDS.has(farmId)) return false;
  if (farmId === "mauli-training") return true;
  const user = await clerkClient.users.getUser(userId);
  return user.emailAddresses.some((address) => {
    const email = address.emailAddress.trim().toLowerCase();
    return OWNER_EMAILS.has(email) && address.verification?.status === "verified";
  });
}

function clean(value: unknown, limit: number): string {
  return typeof value === "string" ? value.trim().slice(0, limit) : "";
}

function hasValidImageHeader(bytes: Buffer, mimeType: string): boolean {
  if (mimeType === "image/jpeg") return bytes.length > 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (mimeType === "image/png") return bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
  if (mimeType === "image/webp") return bytes.length >= 12 && bytes.subarray(0, 4).toString("ascii") === "RIFF" && bytes.subarray(8, 12).toString("ascii") === "WEBP";
  return false;
}

function list(value: unknown, limit: number): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((item): item is string => typeof item === "string")
    .map((item) => item.trim().slice(0, 360)).filter(Boolean).slice(0, limit);
}

router.get("/history", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Please sign in to view scan history." });

  const farmId = clean(req.query.farmId, 80);
  try {
    if (!(await canAccessFarm(userId, farmId))) {
      const known = FARM_IDS.has(farmId);
      return res.status(known ? 403 : 400).json({ error: known ? "This farm is not assigned to your account." : "Select a valid farm." });
    }
    const user = await clerkClient.users.getUser(userId);
    const privateMetadata = (user.privateMetadata ?? {}) as Record<string, unknown>;
    const rawHistory = privateMetadata[CAMERA_SCAN_HISTORY_KEY];
    const historyMap =
      rawHistory && typeof rawHistory === "object" && !Array.isArray(rawHistory)
        ? rawHistory as Record<string, unknown>
        : {};
    const items = Array.isArray(historyMap[farmId])
      ? (historyMap[farmId] as unknown[])
          .map((item) => readSavedCameraScan(item, farmId))
          .filter((item): item is SavedCameraScan => item !== null)
          .sort((a, b) => Date.parse(b.generatedAt) - Date.parse(a.generatedAt))
          .slice(0, MAX_CAMERA_SCAN_HISTORY_PER_FARM)
      : [];
    return res.json({ items });
  } catch {
    return res.status(502).json({ error: "Could not load this farm's scan history. Please retry." });
  }
});

router.post("/diagnose", async (req, res) => {
  const { userId } = getAuth(req);
  if (!userId) return res.status(401).json({ error: "Please sign in to use Camera AI." });
  if (!isAIConfigured()) return res.status(503).json({ error: "Camera AI is not configured on the API server." });

  const farmId = clean(req.body?.farmId, 80);
  try {
    if (!(await canAccessFarm(userId, farmId))) {
      const known = FARM_IDS.has(farmId);
      return res.status(known ? 403 : 400).json({ error: known ? "This farm is not assigned to your account." : "Select a valid farm." });
    }
  } catch {
    return res.status(502).json({ error: "Could not verify farm access. Please retry." });
  }

  const selected = req.body?.images;
  if (!Array.isArray(selected) || selected.length < 1 || selected.length > MAX_IMAGES) {
    return res.status(400).json({ error: "Select between 1 and 5 crop photos." });
  }

  const images: Array<{ name: string; mimeType: string; data: string }> = [];
  let totalBytes = 0;
  for (const item of selected) {
    if (!item || typeof item !== "object" || Array.isArray(item)) {
      return res.status(400).json({ error: "One selected photo is invalid." });
    }
    const record = item as Record<string, unknown>;
    const mimeType = clean(record.mimeType, 40).toLowerCase();
    const data = typeof record.data === "string" ? record.data : "";
    if (!ALLOWED_TYPES.has(mimeType) || !data || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) {
      return res.status(400).json({ error: "Only valid JPG, PNG and WebP photos are supported." });
    }
    if (data.length > Math.ceil(MAX_IMAGE_BYTES * 4 / 3) + 8) {
      return res.status(413).json({ error: "Each photo must be 2 MB or smaller." });
    }
    const bytes = Buffer.from(data, "base64");
    if (!bytes.length || bytes.length > MAX_IMAGE_BYTES) {
      return res.status(413).json({ error: "Each photo must be 2 MB or smaller." });
    }
    if (!hasValidImageHeader(bytes, mimeType)) {
      return res.status(400).json({ error: "One selected file is not a valid image." });
    }
    totalBytes += bytes.length;
    if (totalBytes > MAX_TOTAL_BYTES) {
      return res.status(413).json({ error: "Combined photo size must be 8 MB or smaller." });
    }
    images.push({ name: clean(record.name, 120) || "crop-photo", mimeType, data });
  }

  const language = LANGUAGES[clean(req.body?.language, 8)] || LANGUAGES.en;
  const crop = clean(req.body?.cropType, 100) || "not supplied";
  const stage = clean(req.body?.cropStage, 80) || "not supplied";
  const farmName = clean(req.body?.farmName, 120) || "selected farm";
  const systemInstruction = [
    "You are SENSOTECH Crop Doctor, an image-assisted crop health triage assistant for Indian farmers.",
    "Write every value in " + language + " using simple farmer-friendly words.",
    "Inspect every supplied image and use only visible evidence. Never pretend unclear details are visible.",
    "Photos suggest possible causes; they do not guarantee a diagnosis. Distinguish likely, possible and uncertain causes.",
    "If similar conditions cannot be distinguished, list alternatives and give a practical field check or request clearer photos.",
    "Do not claim laboratory-confirmed nutrient deficiency from leaf colour alone.",
    "Never invent pesticide registration, chemical dose, spray concentration, tank mix or withdrawal period. Do not prescribe exact chemical quantities.",
    "Give safe checks, basic cultural steps and advise KVK/agricultural expert confirmation before chemical treatment.",
    "If images are blurry, distant or badly lit, say so and request close-ups of the whole plant and affected leaf surfaces.",
    "Return ONLY valid JSON: {\"summary\":string,\"cropAssessment\":string,\"possibleIssues\":[{\"name\":string,\"likelihood\":\"likely\"|\"possible\"|\"uncertain\",\"confidence\":\"high\"|\"medium\"|\"low\",\"visibleSigns\":string,\"whatToCheck\":string}],\"severity\":\"low\"|\"moderate\"|\"high\"|\"urgent\"|\"uncertain\",\"nextSteps\":[string],\"treatmentGuidance\":[string],\"prevention\":[string],\"needMorePhotos\":boolean,\"photoTips\":[string]}.",
    "Limit issues to 3, each action list to 4, and photoTips to 3. No extra keys. Always spell SENSOTECH uppercase.",
  ].join("\n");

  const parts: any[] = [{
    text: "Farm: " + farmName + ". Crop supplied by farmer: " + crop + ". Growth stage: " + stage + ". Review all attached user-submitted crop photos together.",
  }];
  for (let index = 0; index < images.length; index += 1) {
    parts.push({ text: "Photo " + (index + 1) + ": " + images[index].name });
    parts.push({ inlineData: { mimeType: images[index].mimeType, data: images[index].data } });
  }

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts }],
      config: { systemInstruction, responseMimeType: "application/json", maxOutputTokens: 1800 },
    });
    const candidate = (response as any).candidates?.[0];
    if (candidate?.finishReason === "MAX_TOKENS") {
      return res.status(502).json({ error: "Analysis was cut off. Try with fewer photos." });
    }
    const raw = (response.text || "").trim();
    let parsed: Record<string, unknown>;
    try {
      const value: unknown = JSON.parse(raw);
      if (!value || typeof value !== "object" || Array.isArray(value)) throw new Error("Invalid response");
      parsed = value as Record<string, unknown>;
    } catch {
      return res.status(502).json({ error: "Camera AI could not produce a valid analysis. Please retry." });
    }

    const issues = Array.isArray(parsed.possibleIssues) ? parsed.possibleIssues.slice(0, 3) : [];
    const possibleIssues = issues.map((item) => {
      const issue = item && typeof item === "object" ? item as Record<string, unknown> : {};
      const likelihood = clean(issue.likelihood, 20);
      const confidence = clean(issue.confidence, 20);
      return {
        name: clean(issue.name, 140) || "Unclear condition",
        likelihood: (["likely", "possible", "uncertain"].includes(likelihood) ? likelihood : "uncertain") as CameraDiagnosis["possibleIssues"][number]["likelihood"],
        confidence: (["high", "medium", "low"].includes(confidence) ? confidence : "low") as CameraDiagnosis["possibleIssues"][number]["confidence"],
        visibleSigns: clean(issue.visibleSigns, 360),
        whatToCheck: clean(issue.whatToCheck, 360),
      };
    });
    const severity = clean(parsed.severity, 20);
    const diagnosis: CameraDiagnosis = {
      summary: clean(parsed.summary, 900) || "The photos were reviewed, but no clear summary was returned.",
      cropAssessment: clean(parsed.cropAssessment, 500),
      possibleIssues,
      severity: (["low", "moderate", "high", "urgent", "uncertain"].includes(severity) ? severity : "uncertain") as CameraDiagnosis["severity"],
      nextSteps: list(parsed.nextSteps, 4),
      treatmentGuidance: list(parsed.treatmentGuidance, 4),
      prevention: list(parsed.prevention, 4),
      needMorePhotos: parsed.needMorePhotos === true,
      photoTips: list(parsed.photoTips, 3),
    };
    const generatedAt = new Date().toISOString();
    const scan: SavedCameraScan = {
      id: randomUUID(),
      farmId,
      farmName,
      cropType: crop === "not supplied" ? "" : crop,
      cropStage: stage === "not supplied" ? "" : stage,
      generatedAt,
      imageCount: images.length,
      diagnosis,
    };
    const savedToHistory = await saveCameraScanHistory(userId, scan);
    return res.json({
      diagnosis,
      imageCount: images.length,
      generatedAt,
      scan,
      savedToHistory,
      storage: "photos-not-saved; report-history-is-private-to-this-account",
    });
  } catch (error: unknown) {
    req.log.error({ err: error instanceof Error ? error.message : String(error) }, "Camera AI diagnosis failed");
    return res.status(502).json({ error: "Camera AI is temporarily unavailable. Please try again." });
  }
});

export default router;
