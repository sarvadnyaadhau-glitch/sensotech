import { clerkClient, getAuth } from "@clerk/express";
import { Router, type Request } from "express";
import { ai, isAIConfigured } from "@workspace/integrations-gemini-ai";
import { buildPdkvAgresco2026Context, type PdkvAgresco2026Reference } from "../lib/agronomy/pdkv-agresco-2026";
import { buildMpkv2026Context, type Mpkv2026Reference } from "../lib/agronomy/mpkv-rahuri-2026";
import { buildVnmkv2026Context, type Vnmkv2026Reference } from "../lib/agronomy/vnmkv-parbhani-2026";

const router = Router();

const OWNER_EMAILS = new Set([
  "sarvadnyaadhau@gmail.com",
  "vanshalmadhau@gmail.com",
]);

async function canUseLegacyMauliSensor(req: Request, farmId: unknown): Promise<boolean> {
  if (farmId !== "mauli") return false;
  const { userId } = getAuth(req);
  if (!userId) return false;
  const user = await clerkClient.users.getUser(userId);
  return user.emailAddresses.some((address) => {
    const email = address.emailAddress.trim().toLowerCase();
    return OWNER_EMAILS.has(email) && address.verification?.status === "verified";
  });
}

function isServerVerifiedFresh(sensorStatus: unknown): boolean {
  if (!sensorStatus || typeof sensorStatus !== "object" || Array.isArray(sensorStatus)) return false;
  const status = sensorStatus as Record<string, unknown>;
  if (status.status !== "live" || status.isFresh !== true || typeof status.lastUpdatedAt !== "string") return false;
  const timestamp = Date.parse(status.lastUpdatedAt);
  if (!Number.isFinite(timestamp)) return false;
  const age = Date.now() - timestamp;
  return age >= -5 * 60_000 && age <= 15 * 60_000;
}

/* ════════════════════════════════════════════════════════════════════════
   CROP PLANNING ENGINE — Multi-step conversational flow
   ════════════════════════════════════════════════════════════════════════ */

interface CropSchedule {
  landPrep: string;
  seedTreatment: string;
  sowing: string;
  pestInspectionDates: string[];
  harvestDate: string;
  totalDays: number;
}

const langMap: Record<string, string> = {
  en: "English",
  mr: "Marathi",
  hi: "Hindi",
};

/* ── Attach matched PDKV research references without changing crop ranking ── */
type PdkvCropReferenceGroup = {
  crop: string;
  recommendations: PdkvAgresco2026Reference[];
};

function optionalText(value: unknown, maxLength = 120): string {
  return typeof value === "string" ? value.trim().slice(0, maxLength) : "";
}

function buildCropPlanningPdkvReferences(
  crops: string[],
  details: Record<string, unknown>,
): PdkvCropReferenceGroup[] {
  const location = optionalText(details.farmLocation ?? details.location, 160);
  if (!location) return [];

  return crops.flatMap((crop) => {
    const matched = buildPdkvAgresco2026Context({
      crop,
      cropStage: optionalText(details.cropStage, 100),
      soilType: optionalText(details.soilType, 100),
      irrigationMethod: optionalText(details.irrigationMethod, 100),
      location,
      season: optionalText(details.season, 40),
      cropSequence: optionalText(details.cropSequence, 160),
      productionSystem: optionalText(details.productionSystem, 40),
      cropPurpose: optionalText(details.cropPurpose, 100),
    }).matchedRecommendations;

    return matched.length ? [{ crop, recommendations: matched }] : [];
  });
}

type MpkvCropReferenceGroup = {
  crop: string;
  recommendations: Mpkv2026Reference[];
};

function buildCropPlanningMpkvReferences(
  crops: string[],
  details: Record<string, unknown>,
): MpkvCropReferenceGroup[] {
  const location = optionalText(details.farmLocation ?? details.location, 160);
  if (!location) return [];

  return crops.flatMap((crop) => {
    const matched = buildMpkv2026Context({
      crop,
      cropStage: optionalText(details.cropStage, 100),
      soilType: optionalText(details.soilType, 100),
      irrigationMethod: optionalText(details.irrigationMethod, 100),
      location,
      season: optionalText(details.season, 40),
      cropSequence: optionalText(details.cropSequence, 160),
      productionSystem: optionalText(details.productionSystem, 40),
      cropPurpose: optionalText(details.cropPurpose, 100),
    }).matchedRecommendations;

    return matched.length ? [{ crop, recommendations: matched }] : [];
  });
}

type VnmkvCropReferenceGroup = {
  crop: string;
  recommendations: Vnmkv2026Reference[];
};

function buildCropPlanningVnmkvReferences(
  crops: string[],
  details: Record<string, unknown>,
): VnmkvCropReferenceGroup[] {
  const location = optionalText(details.farmLocation ?? details.location, 160);
  if (!location) return [];

  return crops.flatMap((crop) => {
    const matched = buildVnmkv2026Context({ crop, location }).matchedRecommendations;
    return matched.length ? [{ crop, recommendations: matched }] : [];
  });
}

/* ── Crop timeline data (days relative to start) ── */
const CROP_TIMELINES: Record<string, {
  totalDays: number;
  landPrep: number;          // day offset
  seedTreatment: number;      // day offset
  sowing: number;             // day offset
  pestInspections: number[];  // day offsets
  harvest: number;            // day offset
}> = {
  Cotton: {
    totalDays: 160,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [15, 30, 45, 60, 75, 90, 105, 120, 135, 150],
    harvest: 155,
  },
  Pomegranate: {
    totalDays: 200,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 7,
    pestInspections: [30, 60, 90, 120, 150, 180],
    harvest: 190,
  },
  Soybean: {
    totalDays: 100,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 2,
    pestInspections: [15, 30, 45, 60, 75, 90],
    harvest: 95,
  },
  Wheat: {
    totalDays: 130,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 5,
    pestInspections: [20, 40, 60, 80, 100, 120],
    harvest: 125,
  },
  "Bengal Gram": {
    totalDays: 120,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [15, 30, 45, 60, 75, 90, 105],
    harvest: 115,
  },
  Rice: {
    totalDays: 140,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 5,
    pestInspections: [20, 40, 60, 80, 100, 120],
    harvest: 135,
  },
  Maize: {
    totalDays: 110,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [15, 30, 45, 60, 75, 90],
    harvest: 105,
  },
  Turmeric: {
    totalDays: 270,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 7,
    pestInspections: [30, 60, 90, 120, 150, 180, 210, 240],
    harvest: 260,
  },
  Onion: {
    totalDays: 130,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 5,
    pestInspections: [20, 40, 60, 80, 100, 120],
    harvest: 125,
  },
  Tomato: {
    totalDays: 100,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [15, 30, 45, 60, 75, 90],
    harvest: 95,
  },
  Lemon: {
    totalDays: 180,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 10,
    pestInspections: [30, 60, 90, 120, 150],
    harvest: 170,
  },
  Groundnut: {
    totalDays: 110,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [20, 40, 60, 80, 100],
    harvest: 105,
  },
  Jowar: {
    totalDays: 105,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 5,
    pestInspections: [20, 40, 60, 80],
    harvest: 100,
  },
  Bajra: {
    totalDays: 80,
    landPrep: 0,
    seedTreatment: 0,
    sowing: 3,
    pestInspections: [15, 30, 45, 60],
    harvest: 75,
  },
};

/* ── Date formatting helper ── */
function addDays(base: string, offset: number): string {
  const d = new Date(base);
  d.setDate(d.getDate() + offset);
  return d.toLocaleDateString("en-IN", {
    day: "numeric", month: "short", year: "numeric",
  });
}

/* ── Generate schedule for a crop + start date ── */
function generateSchedule(crop: string, startDate: string): CropSchedule | null {
  const tl = CROP_TIMELINES[crop];
  if (!tl) return null;
  return {
    landPrep: addDays(startDate, tl.landPrep),
    seedTreatment: addDays(startDate, tl.seedTreatment),
    sowing: addDays(startDate, tl.sowing),
    pestInspectionDates: tl.pestInspections.map((d) => addDays(startDate, d)),
    harvestDate: addDays(startDate, tl.harvest),
    totalDays: tl.totalDays,
  };
}

/* ── Format schedule in the selected language ── */
function formatSchedule(
  schedule: CropSchedule,
  crop: string,
  startDate: string,
  lang: string,
): string {
  const l = langMap[lang] || "English";

  if (l === "Hindi") {
    return `📅 **${crop} की सामान्य खेती रूपरेखा** (शुरू: ${startDate})

**भूमि तैयारी:** ${schedule.landPrep}
**बीज उपचार:** ${schedule.seedTreatment}
**बोवाई का अनुमान:** ${schedule.sowing}

**कीट जांच के याद दिलाने वाले दिन:**
${schedule.pestInspectionDates.map((d) => `• ${d}`).join("\n")}

**कटाई का अनुमान:** ${schedule.harvestDate}
**अनुमानित कुल अवधि:** ${schedule.totalDays} दिन

**पानी:** कोई तय तारीख या मात्रा नहीं। जड़ के पास नमी, फसल की अवस्था और स्थानीय बारिश देखकर फैसला करें।
**खाद:** कोई तय तारीख या मात्रा नहीं। मिट्टी की जांच और कृषि विभाग की फसल-विशेष सलाह के बिना खाद की मात्रा तय न करें।
यह तारीखें सामान्य अनुमान हैं, खेत की लाइव योजना नहीं। अगले काम के लिए AI Farm Advisor में फसल की सही अवस्था और खेत की जानकारी दें।`;
  }

  if (l === "Marathi") {
    return `📅 **${crop} ची सामान्य शेती रूपरेषा** (सुरू: ${startDate})

**जमीन तयार करणे:** ${schedule.landPrep}
**बियाणे प्रक्रिया:** ${schedule.seedTreatment}
**पेरणीचा अंदाज:** ${schedule.sowing}

**कीड तपासणीची आठवण:**
${schedule.pestInspectionDates.map((d) => `• ${d}`).join("\n")}

**कापणीचा अंदाज:** ${schedule.harvestDate}
**अंदाजे कालावधी:** ${schedule.totalDays} दिवस

**पाणी:** ठरलेली तारीख किंवा मात्रा नाही. मुळाजवळील ओलावा, पिकाची अवस्था आणि स्थानिक पाऊस पाहून निर्णय घ्या.
**खत:** ठरलेली तारीख किंवा मात्रा नाही. माती तपासणी आणि कृषी विभागाच्या पीक-विशिष्ट शिफारशीशिवाय खताचे प्रमाण ठरवू नका.
या तारखा सामान्य अंदाज आहेत, शेताचे थेट वेळापत्रक नाही. पुढील कामासाठी AI Farm Advisor मध्ये पिकाची खरी अवस्था आणि शेताची माहिती द्या.`;
  }

  return `📅 **${crop} General Cultivation Outline** (Start: ${startDate})

**Land preparation:** ${schedule.landPrep}
**Seed treatment:** ${schedule.seedTreatment}
**Estimated sowing:** ${schedule.sowing}

**Pest inspection reminders:**
${schedule.pestInspectionDates.map((d) => `• ${d}`).join("\n")}

**Estimated harvest:** ${schedule.harvestDate}
**Estimated crop duration:** ${schedule.totalDays} days

**Water:** No fixed date or quantity. Check moisture near the roots, actual crop stage and local rainfall before deciding.
**Fertilizer:** No fixed date or quantity. Do not set a dose without a soil test and a crop-specific local recommendation.
These are broad reference estimates, not a live field schedule. For next-step advice, provide the actual crop stage and farm details in AI Farm Advisor.`;
}

/* ── Preliminary crop screening from fresh pH + moisture readings only ── */
function validateScreeningData(sensorData: unknown): string | null {
  if (!sensorData || typeof sensorData !== "object" || Array.isArray(sensorData)) {
    return "Sensor readings are missing. Refresh the sensor before crop screening.";
  }
  const values = sensorData as Record<string, unknown>;
  if (values.ph === null || values.ph === undefined || values.ph === "") {
    return "A current pH reading is required.";
  }
  if (values.moisture === null || values.moisture === undefined || values.moisture === "") {
    return "A current moisture reading is required.";
  }
  const ph = Number(values.ph);
  const moisture = Number(values.moisture);
  if (!Number.isFinite(ph) || ph < 0 || ph > 14) {
    return "A valid pH reading from 0 to 14 is required.";
  }
  if (!Number.isFinite(moisture) || moisture < 0 || moisture > 100) {
    return "A valid moisture reading from 0 to 100 is required.";
  }
  return null;
}

function recommendCrops(sensorData: any): string[] {
  const moisture = Number(sensorData.moisture);
  const ph = Number(sensorData.ph);
  const crops: string[] = [];

  // Broad pH and moisture filter only; NPK, season, soil texture and water access are not evaluated.
  if (ph >= 6.0 && ph <= 8.0 && moisture >= 40 && moisture <= 70) {
    crops.push("Cotton");
  }
  // Soybean: pH 6.0-7.5, moderate moisture
  if (ph >= 6.0 && ph <= 7.5 && moisture >= 35 && moisture <= 65) {
    crops.push("Soybean");
  }
  // Wheat: pH 6.5-7.5, moderate moisture
  if (ph >= 6.5 && ph <= 7.5 && moisture >= 30 && moisture <= 60) {
    crops.push("Wheat");
  }
  // Rice: pH 5.5-7.5, high moisture
  if (ph >= 5.5 && ph <= 7.5 && moisture >= 50) {
    crops.push("Rice");
  }
  // Pomegranate: pH 6.0-7.5, moderate moisture
  if (ph >= 6.0 && ph <= 7.5 && moisture >= 35) {
    crops.push("Pomegranate");
  }
  // Bengal Gram: pH 6.0-8.5, moderate moisture
  if (ph >= 6.0 && ph <= 8.5 && moisture >= 30) {
    crops.push("Bengal Gram");
  }
  // Maize: pH 5.8-7.5, moderate moisture
  if (ph >= 5.8 && ph <= 7.5 && moisture >= 35) {
    crops.push("Maize");
  }
  // Groundnut: pH 6.0-7.5, moderate moisture
  if (ph >= 6.0 && ph <= 7.5 && moisture >= 35) {
    crops.push("Groundnut");
  }
  // Jowar: pH 5.5-7.5, moderate moisture
  if (ph >= 5.5 && ph <= 7.5 && moisture >= 30) {
    crops.push("Jowar");
  }
  // Bajra: pH 5.5-7.5, moderate moisture
  if (ph >= 5.5 && ph <= 7.5 && moisture >= 30) {
    crops.push("Bajra");
  }

  // No fallback guesses: an empty list means no crop matched these broad checks.
  return crops;
}

/* ── Format recommendation message ── */
function formatRecommendation(crops: string[], sensorData: any, lang: string): string {
  const l = langMap[lang] || "English";
  const cropList = crops.map((c, i) => `${i + 1}. ${c}`).join("\n");

  if (l === "Hindi") {
    const cropResult = crops.length
      ? `**संभावित फसलें (सिर्फ शुरुआती जांच):**\n${cropList}`
      : "इन pH और नमी की रीडिंग से कोई फसल मेल नहीं खाई।";
    return `**शुरुआती जांच — सिर्फ pH और नमी:**\npH: ${sensorData.ph} | नमी: ${sensorData.moisture}%\n\n${cropResult}\n\nयह अंतिम फसल सलाह नहीं है। मौसम, मिट्टी का प्रकार, पानी और स्थानीय कृषि सलाह भी जरूरी हैं।\n\nNPK सेंसर के नंबरों की इकाई और जांच पक्की नहीं है, इसलिए उन्हें इस जांच में इस्तेमाल नहीं किया गया।`;
  }

  if (l === "Marathi") {
    const cropResult = crops.length
      ? `**संभाव्य पिके (फक्त प्राथमिक तपासणी):**\n${cropList}`
      : "या pH आणि ओलाव्याच्या रीडिंगमध्ये कोणतेही पीक जुळले नाही.";
    return `**प्राथमिक तपासणी — फक्त pH आणि ओलावा:**\npH: ${sensorData.ph} | ओलावा: ${sensorData.moisture}%\n\n${cropResult}\n\nहा अंतिम पीक सल्ला नाही. हवामान, मातीचा प्रकार, पाणी आणि स्थानिक कृषी सल्ला देखील आवश्यक आहे.\n\nNPK सेन्सरच्या आकड्यांची एकके आणि अचूकता तपासलेली नाही, म्हणून ते या तपासणीत वापरलेले नाहीत.`;
  }

  const cropResult = crops.length
    ? `**Possible crops (initial screening only):**\n${cropList}`
    : "No crop matched these broad pH and moisture checks.";
  return `**Initial screening — pH and moisture only:**\npH: ${sensorData.ph} | Moisture: ${sensorData.moisture}%\n\n${cropResult}\n\nThis is not a final crop recommendation. Season, soil type, water availability and local agronomy must also be checked.\n\nNPK sensor units and calibration are not verified, so those values are not used in this screening.`;
}

/* ── Confirm plan prompt ── */
function confirmPlanPrompt(crop: string, lang: string): string {
  const l = langMap[lang] || "English";
  if (l === "Hindi") return `\u{1F33E} **${crop}** चुन लिया गया।\n\nक्या मैं इसकी पूरी खेती योजना तैयार करूं?`;
  if (l === "Marathi") return `\u{1F33E} **${crop}** निवडले.\n\nकाय मी याची संपूर्ण शेती योजना तयार करावी?`;
  return `\u{1F33E} **${crop}** selected.\n\nShould I generate a complete cultivation plan?`;
}

/* ── Ask for date prompt ── */
function askDatePrompt(crop: string, lang: string): string {
  const l = langMap[lang] || "English";
  if (l === "Hindi") return `\u{1F4C5} **${crop}** की खेती योजना के लिए, कृपया शुरू तारीख बताएं।`;
  if (l === "Marathi") return `\u{1F4C5} **${crop}** ची शेती योजना साठी, कृपया सुरू तारीख सांगा.`;
  return `\u{1F4C5} For the **${crop}** cultivation plan, please tell me the start date.`;
}

/* ── Try to parse a date from user text ── */
function parseDate(text: string): Date | null {
  const t = text.trim();
  const iso = new Date(t);
  if (!isNaN(iso.getTime())) return iso;

  const patterns = [
    /(\d{1,2})\s+(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec)[a-z]*\s+(\d{4})/i,
    /(\d{1,2})\/(\d{1,2})\/(\d{4})/,
    /(\d{1,2})-(\d{1,2})-(\d{4})/,
    /(\d{1,2})\s+(\d{1,2})\s+(\d{4})/,
  ];
  const months: Record<string, number> = {
    jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5,
    jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11,
  };

  for (const p of patterns) {
    const m = t.match(p);
    if (m) {
      let d: number, mo: number, y: number;
      if (m[0].toLowerCase().includes("jan") || m[0].toLowerCase().includes("feb")) {
        const mn = m[2].toLowerCase().substring(0, 3);
        d = parseInt(m[1], 10);
        mo = months[mn] ?? 0;
        y = parseInt(m[3], 10);
      } else {
        d = parseInt(m[1], 10);
        mo = parseInt(m[2], 10) - 1;
        y = parseInt(m[3], 10);
      }
      const candidate = new Date(y, mo, d);
      if (!isNaN(candidate.getTime())) return candidate;
    }
  }

  const lower = t.toLowerCase();
  const now = new Date();
  if (lower.includes("today")) return now;
  if (lower.includes("tomorrow")) { const d = new Date(now); d.setDate(d.getDate() + 1); return d; }
  if (lower.includes("next week")) { const d = new Date(now); d.setDate(d.getDate() + 7); return d; }

  return null;
}

/* ════════════════════════════════════════════════════════════════
   API ROUTES
   ════════════════════════════════════════════════════════════════ */

/* ── Step 1: Get crop recommendations ── */
router.post("/recommend", async (req, res) => {
  const { sensorData, language, sensorStatus, farmId, farmLocation, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage } = req.body ?? {};
  try {
    if (!(await canUseLegacyMauliSensor(req, farmId))) {
      res.status(403).json({ error: "Crop screening is only enabled for the assigned physical farm sensor." });
      return;
    }
  } catch {
    res.status(502).json({ error: "Could not verify farm access. Please retry." });
    return;
  }
  if (!isServerVerifiedFresh(sensorStatus)) {
    res.status(409).json({
      error: language === "hi"
        ? "नई सेंसर रीडिंग नहीं मिली। फसल की शुरुआती जांच से पहले सेंसर अपडेट करें।"
        : language === "mr"
          ? "नवीन सेन्सर रीडिंग मिळाली नाही. पीक तपासणीपूर्वी सेन्सर अपडेट करा."
          : "Fresh timestamped Mauli sensor readings are required before crop screening. Update the sensor first.",
    });
    return;
  }
  const validationError = validateScreeningData(sensorData);
  if (validationError) {
    res.status(422).json({ error: validationError });
    return;
  }
  try {
    const crops = recommendCrops(sensorData);
    // PDKV references are supporting research only. They never change the pH/moisture shortlist.
    const pdkv2026References = buildCropPlanningPdkvReferences(crops, {
      farmLocation, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage,
    });
    const mpkv2026References = buildCropPlanningMpkvReferences(crops, {
      farmLocation, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage,
    });
    const vnmkv2026References = buildCropPlanningVnmkvReferences(crops, { farmLocation });
    const response = formatRecommendation(crops, sensorData, language || "en");
    res.json({
      type: "recommendation",
      crops,
      answer: response,
      pdkv2026References,
      mpkv2026References,
      vnmkv2026References,
    });
  } catch {
    res.status(500).json({ answer: "Failed to generate recommendations." });
  }
});

/* ── Step 2: Confirm crop selection ── */
router.post("/confirm", (req, res) => {
  const { crop, language } = req.body;
  try {
    const answer = confirmPlanPrompt(crop, language || "en");
    res.json({
      type: "confirm",
      crop,
      answer,
    });
  } catch {
    res.status(500).json({ answer: "Failed to confirm crop." });
  }
});

/* ── Step 3: Ask for start date ── */
router.post("/ask-date", (req, res) => {
  const { crop, language } = req.body;
  try {
    const answer = askDatePrompt(crop, language || "en");
    res.json({
      type: "ask-date",
      crop,
      answer,
    });
  } catch {
    res.status(500).json({ answer: "Failed to ask for date." });
  }
});

/* ── Step 4: Generate schedule ── */
router.post("/schedule", (req, res) => {
  const { crop, startDate, language } = req.body;
  try {
    const parsed = parseDate(startDate);
    if (!parsed) {
      res.status(400).json({
        answer: language === "hi"
          ? "तारीख समझ नहीं आई। कृपया सही तारीख बताएं (उदाहरण: 15 जनवरी 2026)।"
          : language === "mr"
          ? "तारीख समजली नाही. कृपया योग्य तारीख सांगा (उदाहरण: 15 जानेवारी 2026)."
          : "Could not understand the date. Please provide a valid date (e.g., 15 January 2026).",
      });
      return;
    }

    const isoDate = parsed.toISOString().split("T")[0];
    const schedule = generateSchedule(crop, isoDate);
    if (!schedule) {
      res.status(400).json({
        answer: language === "hi"
          ? `माफ करें, ${crop} के लिए खेती योजना उपलब्ध नहीं है।`
          : language === "mr"
          ? `माफ करा, ${crop} साठी शेती योजना उपलब्ध नाही.`
          : `Sorry, cultivation plan for ${crop} is not available.`,
      });
      return;
    }

    const formatted = formatSchedule(schedule, crop, isoDate, language || "en");
    res.json({
      type: "schedule",
      crop,
      startDate: isoDate,
      schedule,
      answer: formatted,
    });
  } catch {
    res.status(500).json({ answer: "Failed to generate schedule." });
  }
});

/* ── Fallback: parse any crop-related intent and route ── */
router.post("/ask", async (req, res) => {
  const { question, language, sensorData, sensorStatus, farmName, farmLocation, cropType, farmId, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage } = req.body ?? {};
  const l = language || "en";
  if (typeof question !== "string" || !question.trim()) {
    return res.status(400).json({ answer: "Please enter a farming question." });
  }
  if (!sensorData || typeof sensorData !== "object" || Array.isArray(sensorData)) {
    return res.status(400).json({ answer: "Farm sensor information is missing." });
  }

  // Quick intent detection for crop planning
  const q = (question || "").toLowerCase();
  const isRecommend = /which crop|kons?i fasal|kons?i ph?asl|kons?i piik|kons?e pik|kouns?i fasal|kaun sa crop|kaun si fasal|kaun sa beej|kons?i beej|suggest crop|recommend crop|best crop|suitabl[...]/i.test(q);
  const isYes = /^(yes|haan|ha|h|haan|ha|yes|y|hooo|hoo|hooo|han|haan|hnn|haan|haa|ho|ho|haan|hn)$/i.test(q.trim());
  const isNo = /^(no|nahi|na|n|nhi|nahi|naa|nah|nahe|naheen|naa)$/i.test(q.trim());

  // If it's a recommendation request, return recommendations
  if (isRecommend) {
    try {
      if (!(await canUseLegacyMauliSensor(req, farmId))) {
        return res.status(403).json({ answer: "Crop screening is only enabled for the assigned physical farm sensor." });
      }
    } catch {
      return res.status(502).json({ answer: "Could not verify farm access. Please retry." });
    }
    if (!isServerVerifiedFresh(sensorStatus)) {
      return res.status(409).json({
        answer: l === "hi"
          ? "फसल की शुरुआती जांच के लिए ताज़ा सेंसर रीडिंग चाहिए। पहले सेंसर अपडेट करें।"
          : l === "mr"
            ? "पीक तपासणीसाठी नवीन सेन्सर रीडिंग आवश्यक आहेत. आधी सेन्सर अपडेट करा."
            : "Fresh timestamped Mauli sensor readings are required for crop screening. Update the sensor first.",
      });
    }
    const validationError = validateScreeningData(sensorData);
    if (validationError) return res.status(422).json({ answer: validationError });
    const crops = recommendCrops(sensorData);
    // Keep PDKV research separate from the preliminary pH/moisture crop screening.
    const pdkv2026References = buildCropPlanningPdkvReferences(crops, {
      farmLocation, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage,
    });
    const mpkv2026References = buildCropPlanningMpkvReferences(crops, {
      farmLocation, soilType, irrigationMethod, season, cropSequence, productionSystem, cropPurpose, cropStage,
    });
    const vnmkv2026References = buildCropPlanningVnmkvReferences(crops, { farmLocation });
    const response = formatRecommendation(crops, sensorData, l);
    return res.json({
      type: "recommendation",
      crops,
      answer: response,
      pdkv2026References,
      mpkv2026References,
      vnmkv2026References,
    });
  }

  // If it's a simple yes/no, handle it through the normal flow
  // The frontend will handle state management
  // Fallback to Gemini for everything else
  if (!isAIConfigured()) {
    return res.status(503).json({ answer: l === "mr" ? "AI service not configured" : l === "hi" ? "AI service not configured" : "AI service not configured" });
  }

  try {
    const langName = langMap[l] || "English";
    const crop = cropType || sensorData.crop || "not confirmed";
    const sensorIsFresh = sensorStatus?.isFresh === true && sensorStatus?.status === "live";
    const read = (value: unknown) => {
      if (value === null || value === undefined || value === "") return "not available";
      const number = Number(value);
      return Number.isFinite(number) ? String(number) : "not available";
    };

    const systemPrompt = `You are SENSOTECH, a practical farm helper.
Reply only in ${langName}. Use very simple words and 2–4 short sentences.
Selected farm: ${farmName || "selected farm"}. Crop: ${crop}.
Sensor feed: ${sensorIsFresh ? "recent update received" : "not verified as recent; do not call readings live"}.
Sensor moisture: ${read(sensorData.moisture)}.
Sensor pH: ${read(sensorData.ph)}.
Sensor N: ${read(sensorData.nitrogen)}; P: ${read(sensorData.phosphorus)}; K: ${read(sensorData.potassium)}.
Do not fill missing readings with guesses. Device readings are not a laboratory soil test.
Do not prescribe exact fertilizer or pesticide doses. Do not claim a plant, pest, disease or satellite image was inspected unless supplied.
Answer only the question asked. Ask at most one short question when an essential detail is missing.
Always spell the brand SENSOTECH in uppercase.`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: question.trim() }] }],
      config: { systemInstruction: systemPrompt, maxOutputTokens: 500 },
    });

    const answer: string =
      response.text ||
      (response as any).candidates?.[0]?.content?.parts?.[0]?.text ||
      (response as any).candidates?.[0]?.content?.parts?.map((p: any) => p.text).filter(Boolean).join("") ||
      "";

    if (!answer.trim()) {
      return res.status(502).json({ answer: "SENSOTECH AI returned an empty answer. Please try again." });
    }
    return res.json({
      answer: answer.replace(/Sensotech/gi, "SENSOTECH").trim(),
      confidence: sensorIsFresh ? "recent-device-readings-not-lab-verified" : "general-guidance-no-verified-current-sensor-data",
    });
  } catch (error) {
    req.log.error({ error }, "Crop plan fallback error");
    return res.status(502).json({ answer: l === "mr"
        ? "माफ करा, AI सध्या उपलब्ध नाही. कृपया पुन्हा प्रयत्न करा."
        : l === "hi"
        ? "माफ करें, AI अभी उपलब्ध नहीं है। कृपया दोबारा कोशिश करें।"
        : "Sorry, AI is temporarily unavailable. Please try again." });
  }
});

export default router;
