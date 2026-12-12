import { Router } from "express";
import { ai, isAIConfigured } from "@workspace/integrations-gemini-ai";

const router = Router();

function displayReading(value: unknown): string {
  if (value === null || value === undefined || value === "") return "not available";
  const number = Number(value);
  return Number.isFinite(number) ? String(number) : "not available";
}

router.post("/ask", async (req, res) => {
  const {
    question,
    language,
    sensorData,
    sensorStatus,
    farmName,
    farmId,
    cropType,
  } = req.body ?? {};

  if (typeof question !== "string" || !question.trim()) {
    res.status(400).json({ error: "Please enter a farming question." });
    return;
  }
  if (question.length > 1000) {
    res.status(400).json({ error: "Question is too long. Keep it under 1,000 characters." });
    return;
  }
  if (!sensorData || typeof sensorData !== "object" || Array.isArray(sensorData)) {
    res.status(400).json({ error: "Farm sensor information is missing." });
    return;
  }
  if (!isAIConfigured()) {
    res.status(503).json({ error: "Farm AI is not configured on the API server." });
    return;
  }

  const languageNames: Record<string, string> = {
    en: "English",
    hi: "simple Hindi",
    mr: "simple Marathi",
  };
  const answerLanguage = languageNames[language] || "English";
  const selectedFarm = typeof farmName === "string" && farmName.trim() ? farmName.trim() : "selected farm";
  const selectedCrop =
    typeof cropType === "string" && cropType.trim()
      ? cropType.trim()
      : typeof sensorData.crop === "string" && sensorData.crop.trim()
        ? sensorData.crop.trim()
        : "not confirmed";
  const sensorIsFresh = sensorStatus?.isFresh === true && sensorStatus?.status === "live";

  const readings = [
    "Soil moisture sensor reading: " + displayReading(sensorData.moisture) + (sensorData.moisture == null ? "" : "% (device-reported)"),
    "Soil pH sensor reading: " + displayReading(sensorData.ph),
    "Nitrogen sensor reading: " + displayReading(sensorData.nitrogen),
    "Phosphorus sensor reading: " + displayReading(sensorData.phosphorus),
    "Potassium sensor reading: " + displayReading(sensorData.potassium),
    "Temperature sensor reading: " + displayReading(sensorData.temperature),
    "EC sensor reading: " + displayReading(sensorData.ec),
  ].join("\n");

  const systemPrompt = [
    "You are SENSOTECH, a practical farm helper for Indian farmers.",
    "LANGUAGE: Reply only in " + answerLanguage + ". Use everyday words a young child can understand.",
    "LENGTH: Answer only the question asked. Use 2–4 short sentences or at most 3 very short bullets. Do not add a long introduction or unrelated advice.",
    "SELECTED FARM: " + selectedFarm + " (farm ID: " + String(farmId || "not supplied") + ").",
    "CURRENT CROP: " + selectedCrop + ". Treat this as unconfirmed unless the farmer or reliable farm record confirms it.",
    "SENSOR FEED STATUS: " + (sensorIsFresh ? "recent update received" : "not verified as recent; do not call these readings live or current") + ".",
    readings,
    "DATA QUALITY AND SAFETY:",
    "- A missing reading is unknown. Never fill it with a guessed value or a typical value.",
    "- If the sensor feed is not recent, say so before using any reading for a decision.",
    "- Device NPK, pH, EC and moisture values are field-sensor readings, not a laboratory soil test. Do not treat their units or accuracy as laboratory-certified.",
    "- Do not prescribe an exact fertilizer, pesticide, chemical dose, irrigation duration, or pump schedule from these values alone.",
    "- For irrigation, use the sensor reading only as one clue. Ask the farmer to check moisture near the crop roots and consider crop stage and rainfall.",
    "- Satellite imagery is not supplied in this request. Do not claim to have inspected satellite imagery, field photos, pests or individual plants.",
    "- Do not diagnose a pest or disease without a clear plant photo or field inspection.",
    "- If important information is missing, say exactly what is missing and ask only one useful follow-up question.",
    "- Never invent yield, crop health score, field zones, dates, rainfall, or actions taken.",
    "BRAND: Always write SENSOTECH in uppercase.",
  ].join("\n");

  try {
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: question.trim() }] }],
      config: {
        systemInstruction: systemPrompt,
        maxOutputTokens: 500,
      },
    });

    const candidate = (response as any).candidates?.[0];
    const answer: string =
      response.text ||
      candidate?.content?.parts?.map((part: any) => part.text).filter(Boolean).join("") ||
      "";

    if (!answer.trim()) {
      res.status(502).json({ error: "SENSOTECH AI returned an empty answer. Please try again." });
      return;
    }
    if (candidate?.finishReason === "MAX_TOKENS") {
      res.status(502).json({ error: "The answer was cut off. Please ask the question again in fewer words." });
      return;
    }

    res.json({
      answer: answer.replace(/Sensotech/gi, "SENSOTECH").trim(),
      confidence: sensorIsFresh
        ? "recent-device-readings-not-lab-verified"
        : "general-guidance-no-verified-current-sensor-data",
    });
  } catch (error: unknown) {
    req.log.error(
      { err: error instanceof Error ? { message: error.message, stack: error.stack } : String(error) },
      "Farm AI error",
    );

    const isConfigError = error instanceof Error && /not configured/i.test(error.message);
    if (isConfigError) {
      res.status(503).json({ error: "Farm AI is not configured on the API server." });
    } else {
      res.status(502).json({ error: "SENSOTECH AI is temporarily unavailable. Please try again." });
    }
  }
});

export default router;
