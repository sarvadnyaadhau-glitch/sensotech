# Open-Meteo integration

SENSOTECH uses Open-Meteo through the authenticated API server route `GET /api/weather/forecast`.

## Features

- Current model snapshot: 2 m air temperature, apparent temperature, relative humidity, precipitation, 10 m wind speed and WMO weather code.
- Daily forecast: weather code, minimum/maximum temperature, precipitation total, maximum precipitation probability and FAO reference evapotranspiration (ET0).
- Hourly shallow-soil context: 0 cm soil temperature and 0–1 cm soil-moisture estimate.
- Satellite View requests weather for the centre of the saved farm boundary. This is contextual weather at the boundary centre, not a raster satellite band or an on-field weather station.
- Farm Dashboard uses the same authenticated forecast service for its Akola 5-day cards.
- Crop Intelligence passes the expanded forecast context to the AI action planner.

## API

`GET /api/weather/forecast?location=Akola%2C%20Maharashtra&forecastDays=5`

or, for a saved boundary:

`GET /api/weather/forecast?latitude=20.70&longitude=77.00&forecastDays=5`

Authentication is required. Forecast days must be an integer from 3 through 7. The server caches a forecast for 15 minutes in process memory and the route sends a private 10-minute cache directive.

## Credentials and commercial use

Without `OPEN_METEO_API_KEY`, the service uses Open-Meteo's public forecast and geocoding endpoints without an API key. Open-Meteo limits the free endpoints to non-commercial use and does not provide an uptime guarantee. Before commercial deployment or commercial operation, select a plan that grants commercial use and add its API key as the Render API service secret `OPEN_METEO_API_KEY`; the service then switches to the customer endpoints. Never put the key in frontend code or commit it to the repository.

## Interpretation and safety

- Open-Meteo soil temperature and soil moisture are gridded model estimates. They are not measurements from the farm's SENSOTECH hardware, a laboratory, or a verified root-zone probe. They must never replace fresh sensor readings.
- The shallow-soil value is for 0–1 cm. It should not be treated as root-zone water availability.
- ET0 is FAO reference evapotranspiration, not actual crop evapotranspiration or a direct water quantity / pump-runtime recommendation. Crop coefficient, crop stage, area, irrigation system efficiency and local field checks would be required for a crop-water calculation.
- Precipitation probability and rainfall forecasts are model guidance, not a guarantee of rainfall at the farm.
- Farm-boundary weather is sampled at the polygon centre, which can be several kilometres from a grid cell's representative conditions. Use local observation and the farm sensors where available.

## Attribution

Display the attribution: **Weather data by Open-Meteo.com**.
