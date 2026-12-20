import { Router } from "express";
import {
  fetchOpenMeteoForecast,
  fetchOpenMeteoForecastForLocation,
} from "../lib/open-meteo";

const router = Router();

function queryString(value: unknown): string {
  return typeof value === "string" ? value.trim() : "";
}

router.get("/forecast", async (req, res) => {
  const latitudeText = queryString(req.query.latitude);
  const longitudeText = queryString(req.query.longitude);
  const location = queryString(req.query.location);
  const forecastDaysText = queryString(req.query.forecastDays);
  const forecastDays = forecastDaysText ? Number(forecastDaysText) : 5;

  if (
    !Number.isInteger(forecastDays) ||
    forecastDays < 3 ||
    forecastDays > 7
  ) {
    res.status(400).json({ error: "Forecast days must be a whole number from 3 to 7." });
    return;
  }

  const hasLatitude = latitudeText.length > 0;
  const hasLongitude = longitudeText.length > 0;
  if (hasLatitude !== hasLongitude || (location && hasLatitude)) {
    res.status(400).json({
      error: "Provide either a location name or both latitude and longitude.",
    });
    return;
  }

  if (!location && !hasLatitude) {
    res.status(400).json({
      error: "A farm location or saved farm-boundary coordinates are required.",
    });
    return;
  }

  try {
    const forecast =
      hasLatitude && hasLongitude
        ? await fetchOpenMeteoForecast(
            Number(latitudeText),
            Number(longitudeText),
            forecastDays,
          )
        : await fetchOpenMeteoForecastForLocation(location, forecastDays);

    res.set("Cache-Control", "private, max-age=600");
    res.json({ forecast });
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    req.log.error({ err: message }, "Open-Meteo forecast request failed");

    if (
      message === "OPEN_METEO_INVALID_COORDINATES" ||
      message === "OPEN_METEO_INVALID_FORECAST_DAYS" ||
      message === "OPEN_METEO_LOCATION_REQUIRED"
    ) {
      res.status(400).json({ error: "The weather location or request is invalid." });
    } else if (message === "OPEN_METEO_LOCATION_NOT_FOUND") {
      res.status(404).json({ error: "The farm location could not be found." });
    } else if (message.startsWith("OPEN_METEO_FORECAST_FAILED") || message === "OPEN_METEO_EMPTY_FORECAST") {
      res.status(502).json({ error: "Open-Meteo forecast is temporarily unavailable." });
    } else {
      res.status(502).json({ error: "Weather data is temporarily unavailable." });
    }
  }
});

export default router;
