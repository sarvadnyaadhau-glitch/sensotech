# SENSOTECH Phase 3 — Satellite Intelligence Setup

This guide covers the first production integration for farm satellite imagery.

## What is included

- Farm boundary upload from KML or GeoJSON (Polygon, MultiPolygon, and GeoJSON FeatureCollection).
- Manual GPS boundary entry using one latitude, longitude pair per line.
- Boundary validation, preview, and account-level persistence.
- 34 Sentinel-2 Level-2A optical layers through the Copernicus Data Space Ecosystem (CDSE) Sentinel Hub Process API: four visual composites and 30 spectral indices.
- Four Sentinel-1 GRD SAR views (VV, VH, dual-polarization composite and VV/VH ratio) through a separate radar processing pipeline.
- A least-cloud-cover mosaicking preference over a selected date window of up to 60 days.
- Public NASA GIBS browse imagery for Landsat HLS L30, MODIS Terra/Aqua, VIIRS SNPP and MODIS NDVI/land-surface temperature.
- NASA ECOSTRESS Collection 3 (ISS thermal) browse previews discovered by farm boundary and date through CMR / LP DAAC.

## NASA GIBS public imagery (no API key)

The Satellite View also offers a separate **NASA open-imagery** mode. Landsat/MODIS/VIIRS use NASA GIBS; ECOSTRESS uses the CMR/LP DAAC preview path described below. It requests date-specific browse imagery from NASA's public GIBS WMS endpoint and passes the returned image into the same SENSOTECH Satellite AI flow.

Available layers:
- Landsat 8/9 HLS L30 surface-reflectance browse layer — 30 m.
- MODIS Terra true colour — 250 m regional optical context.
- MODIS Aqua true colour — 250 m regional optical context.
- VIIRS SNPP true colour — coarse daily regional optical context.
- MODIS Terra NDVI (8-day) — 250 m regional vegetation trend.
- MODIS Terra daytime land-surface temperature — 1 km regional heat context.

This provider requires no API key or Render secret. SENSOTECH reads each layer's published time extent from NASA GIBS WMS GetCapabilities and identifies the newest published date on or before the date selected in the UI. It then requests up to 12 recent published dates (newest first) and validates the returned transparent PNG pixels. Fully transparent or effectively black/no-data images are rejected; the first usable local preview is returned, and its actual image date is displayed and passed to Satellite AI. This is dynamic per layer and respects each layer's published cadence and gaps. The capabilities response is cached for 15 minutes. The date catalogue describes layer-wide publication availability; it cannot guarantee valid pixels over every farm because local acquisitions, cloud cover and no-data masks vary. The rendered image is a rectangular region around the saved farm boundary, not a farm-polygon clip, and the boundary is not drawn on the image. If none of the 12 latest published dates has usable pixels around the farm, SENSOTECH reports no local image instead of displaying a black preview.

**Critical resolution limitation:** NASA GIBS returns browse visualizations, not raw calibrated bands for SENSOTECH to calculate its own indices. The Landsat 8/9 HLS L30 layer has 30 m source resolution (a one-acre farm contains only about 4–5 nominal pixels). MODIS/VIIRS layers are coarser: a 250 m pixel covers about 6.25 hectares and a 1 km pixel about 100 hectares. SENSOTECH Satellite AI must distinguish the 30 m HLS layer from regional MODIS/VIIRS context and must not diagnose individual plants, nutrients, disease, or irrigation need from browse images. Use Sentinel-2 indices and ground sensor measurements for field-scale checks.

NASA GIBS documentation: https://nasa-gibs.github.io/gibs-api-docs/access-basics/ (WMS GetCapabilities publishes each layer's time dimension, including default and time extent.)

## NASA HLS v2.0 — L30 and S30 acquisition-aware imagery

SENSOTECH provides two harmonized optical products through NASA's public CMR-STAC catalogue and NASA GIBS farm-area WMS rendering:

| Product | CMR-STAC collection | Sensor | Harmonized grid |
|---|---|---|---|
| HLS L30 | `HLSL30_2.0` | Landsat 8/9 OLI | 30 m |
| HLS S30 | `HLSS30_2.0` | Sentinel-2 MSI | 30 m |

Workflow:
1. Search NASA CMR-STAC for the selected product, saved farm geometry and requested date range.
2. Keep actual intersecting granule IDs, acquisition timestamps and cloud-cover metadata.
3. Try the newest acquisitions first.
4. Render a farm-area image through the corresponding NASA GIBS layer at the granule's actual acquisition date. The app does not stretch a full 110 km tile browse thumbnail over a small farm.
5. If CMR has no intersecting granule or GIBS has no usable local pixels for the matching date, return an explicit no-image state instead of a placeholder.

The L30 and S30 products share a 30 m harmonized grid; HLS S30 is **not native 10 m Sentinel-2 imagery**. A 30 m pixel covers 900 m², so small farms contain only a few nominal pixels. Use HLS for broad crop/vegetation trends and consistent cross-sensor time-series context, not plant-level pest diagnosis or exact field prescriptions.

This integration uses CMR granule metadata plus public GIBS browse rendering. It does **not** download or numerically process HLS COG reflectance bands or the Fmask quality layer. Calibrated vegetation-index calculations, farm-polygon zonal statistics and cloud/QA masking require a separate Earthdata-authenticated COG pipeline; browse PNG colours must never be treated as raw reflectance values.

NASA HLS v2.0 data documentation: https://hls.gsfc.nasa.gov/data-products/ and https://hls.gsfc.nasa.gov/data-tools/. CMR-STAC search: https://cmr.earthdata.nasa.gov/stac/LPCLOUD/search. HLS L30/S30 browse layers: https://nasa-gibs.github.io/gibs-api-docs/.

## MODIS Terra + Aqua numerical intelligence (NASA AppEEARS)

SENSOTECH adds an optional numerical MODIS workflow alongside the existing NASA GIBS browse-image layers. It uses NASA LP DAAC AppEEARS point extraction (not the GIBS PNG) to retrieve quality-flagged values for a reproducible interior sample point in the saved farm boundary.

### Products requested

| Platform | Product | Variables | Native pixel / cadence |
|---|---|---|---|
| Terra | MOD13Q1.061 | NDVI, EVI, pixel reliability QA | 250 m, 16-day composite |
| Aqua | MYD13Q1.061 | NDVI, EVI, pixel reliability QA | 250 m, 16-day composite |
| Terra | MOD11A1.061 | Day LST, Night LST, QC_Day, QC_Night | 1 km, daily |
| Aqua | MYD11A1.061 | Day LST, Night LST, QC_Day, QC_Night | 1 km, daily |

Vegetation indices use the product scale factor of 0.0001. Thermal values use the 0.02 Kelvin scale factor and are converted to Celsius. For Terra and Aqua vegetation products, the service requests AppEEARS' selectable `_250m_16_days_pixel_reliability` layer and retains only class 0 (good quality); marginal, snow/ice, cloudy, fill and missing values remain gaps. Thermal products retain only pixels with good mandatory/data QA plus acceptable emissivity/LST error flags. Missing, fill, cloud-affected, marginal or rejected values remain gaps; they are never filled with zero.

The UI supports date ranges up to three years so farmers can inspect the historical time series and compare multiple growing seasons. MODIS vegetation observations are best-pixel 16-day composites; MODIS thermal LST is a daily clear-sky product when local observations pass QA. Terra and Aqua have different overpass times and should not be treated as identical or simultaneous measurements.

### Spatial interpretation — critical

This service submits one point request at a deterministic point inside the largest saved farm polygon (including a check against polygon holes). It does **not** calculate a farm-polygon mean, median, or map of every pixel.

A 250 m MODIS vegetation pixel covers about 6.25 hectares. A 1 km thermal pixel covers about 100 hectares. For most small farms, one MODIS pixel can include roads, neighbouring fields, settlements, water and other land outside the saved boundary. SENSOTECH must label this as a representative nearby pixel sample and must not present it as a farm-wide result or make field-level fertilizer, disease or irrigation prescriptions from these values alone.

Land-surface temperature is surface skin temperature, not air temperature, leaf temperature, soil temperature at root depth, or a direct soil-moisture measurement. Pair it with Sentinel-2, ECOSTRESS where available, Open-Meteo context, ground inspection and the actual SENSOTECH soil probe.

### Terra archive and Aqua continuation

NASA's Terra MODIS science observations ended on 1 December 2026. Its older observations remain useful as a historical archive; do not expect new Terra acquisitions after that date. Aqua MODIS observations continue while the Aqua mission remains operational, though product publication is not instantaneous. The application keeps Terra and Aqua series separate and reports their actual observation dates.

For longer-term continuity beyond the MODIS instruments, NASA/NOAA VIIRS products are a separate future continuity stream (for example, VIIRS vegetation indices and daily day/night LST). They have different spatial resolution, product identifiers, calibration and QA rules; do not splice VIIRS values into a MODIS series without explicit cross-sensor harmonization and provenance labels.

### Configure NASA AppEEARS

This numerical integration requires a NASA Earthdata Login and AppEEARS access. The existing GIBS/CMR browse-image integrations continue to work without these credentials.

1. Create or use a NASA Earthdata Login account at https://urs.earthdata.nasa.gov/.
2. Sign in to NASA AppEEARS at https://appeears.earthdatacloud.nasa.gov/ and complete any required account access or terms.
3. In the Render API service, add the following server-side environment variables:
   - NASA_EARTHDATA_USERNAME — Earthdata Login username.
   - NASA_EARTHDATA_PASSWORD — Earthdata Login password.
4. Save the Render environment variables and redeploy/restart the API service.
5. Open SENSOTECH → Satellite View → NASA and run MODIS numerical intelligence for a saved farm boundary.

The browser never receives the Earthdata credentials. The API authenticates to AppEEARS, submits an asynchronous point task, stores the task reference in the authenticated user's private Clerk metadata, polls task status, downloads the result CSVs and applies scale factors and quality checks before returning the chart data. Task references are associated with the submitting account and cannot be polled by another account.

If the credentials are absent, the dashboard shows the configuration requirement and does not display sample or placeholder values.

Official references:
- NASA LP DAAC AppEEARS API: https://appeears.earthdatacloud.nasa.gov/api/
- AppEEARS point request tutorial: https://appeears.earthdatacloud.nasa.gov/user-guide/tutorials/point-sample.html
- MOD13Q1 Terra vegetation indices: https://lpdaac.usgs.gov/products/mod13q1v061/
- MYD13Q1 Aqua vegetation indices: https://lpdaac.usgs.gov/products/myd13q1v061/
- MOD11A1 Terra daily LST: https://lpdaac.usgs.gov/products/mod11a1v061/
- MYD11A1 Aqua daily LST: https://lpdaac.usgs.gov/products/myd11a1v061/
- Terra MODIS mission status: https://modis.gsfc.nasa.gov/about/terra.php
- NASA VIIRS land product continuity: https://viirsland.gsfc.nasa.gov/Products/NASA/VIIRS_Products.html

## NASA ECOSTRESS ISS thermal imagery

Satellite View includes **NASA ECOSTRESS · ISS thermal LST** as a separate NASA open-data layer.

- Product: `ECO_L2T_LSTE.003` (Collection 3, tiled Level-2 land-surface temperature and emissivity).
- Native grid: 70 m; each tile is approximately 109.8 km square.
- Discovery: the API queries NASA CMR for granules intersecting the saved farm boundary's bounding box, within the 60 days up to the selected date.
- Preview: it chooses the newest matching granule and fetches its public LP DAAC PNG browse image.
- The displayed acquisition date is the actual ECOSTRESS granule date, not just the requested date.

This browse-preview path does not require a new API key or Render secret. **Raw COG/pixel access is a separate future enhancement:** NASA's direct Earthdata Cloud COG workflow uses a free Earthdata Login and temporary cloud credentials. This SENSOTECH preview integration does not download or decode raw COG bands.

### Important interpretation limits

ECOSTRESS is a thermal infrared instrument aboard the International Space Station. It measures instantaneous **land-surface skin temperature**, not weather-station air temperature or direct leaf temperature. ISS overpass timing is variable and coverage is opportunistic, not a guaranteed daily revisit. Clouds and thick smoke can obscure the land surface. The preview is a tile-level browse PNG, not a farm-boundary crop or calibrated per-pixel temperature statistics. Never use its colours alone to confirm crop water stress or decide irrigation.

Use the actual acquisition date, cloud information and field checks when interpreting the image. For numerical surface-temperature analysis, integrate the LST and cloud/quality COG layers with explicit scale/offset and QA handling.

Official references:
- ECOSTRESS product/data guide: https://ecostress.jpl.nasa.gov/data/
- NASA CMR search API: https://cmr.earthdata.nasa.gov/search/site/docs/search/api.html
- ECOSTRESS L2 Collection 3 tiled dataset: https://data.nasa.gov/dataset/ecostress-tiled-land-surface-temperature-and-emissivity-instantaneous-l2-global-70-m-v003
- NASA ECOSTRESS COG access guide: https://nasa.github.io/ECOSTRESS-Data-Resources/python/how-tos/how_to_direct_access_s3_ecostress_cog.html

## Configure the satellite provider

The Render API uses the OAuth client-credentials flow. The client secret stays on the server and is never sent to the browser.

1. Sign in to [Copernicus Data Space](https://dataspace.copernicus.eu/).
2. Open the [Sentinel Hub Dashboard](https://shapps.dataspace.copernicus.eu/dashboard/).
3. In **User Settings → OAuth clients**, create an OAuth client for a server-side application. Do not create a browser/SPA client for this integration.
4. Copy the client ID and client secret when they are displayed. Treat the secret like a password.
5. Open the Render sensotech web service and add these environment variables:

   - CDSE_CLIENT_ID — the OAuth client ID
   - CDSE_CLIENT_SECRET — the OAuth client secret

6. Save the environment variables and let Render deploy the API service. The /api/satellite/status endpoint will report whether both variables are present.

Do not put either value in VITE_* frontend variables, source files, GitHub, a screenshot, or a public chat.

## Add a farm boundary

1. Open **SENSOTECH → Satellite View** while signed in.
2. Choose the correct farm in the app before opening Satellite View.
3. Upload a .kml, .geojson, or .json file, or enter GPS points manually.
4. Manual points must be decimal degrees in latitude, longitude order. GeoJSON/KML coordinates use the GeoJSON/KML order longitude, latitude.
5. Review the boundary outline and choose **Save to account**.
6. Wait until the UI confirms the boundary is saved. It is stored against the signed-in Clerk account and farm ID, so it can be retrieved again on another signed-in device.

### Boundary limits

- Polygon and MultiPolygon geometries are supported.
- The total boundary budget is 200 vertices across outer and inner rings.
- The boundary must fit within a small farm-sized bounding box (0.25° maximum in longitude and latitude).
- Coordinates are rounded to six decimal places.
- Boundary storage uses Clerk private user metadata, not browser local storage. Clerk metadata has an 8 KB maximum; the API enforces a 7.2 KB budget across the user's private metadata to leave a safety margin. If a boundary set exceeds the budget, simplify the polygon or remove an unused farm boundary.
- The current app supports farm IDs mauli, sarvadnya, and kranti. Each account's boundary records are isolated by its authenticated Clerk user ID.

For large farm catalogs, detailed parcel geometry, history, or high-frequency edits, migrate this small metadata store to a dedicated persistent database before increasing the limits.

## Generate imagery

1. Select **Sentinel-2 · Optical** for visual composites and spectral indices, or **Sentinel-1 · Radar** for SAR backscatter products.
2. Choose a layer and a date window no longer than 60 days.
3. Select **Generate satellite view**.
4. Sentinel-2 requests L2A optical data and prefers the least-cloudy overlapping tile. Sentinel-1 requests IW dual-polarization GRD (VV+VH), high-resolution pixel spacing, orthorectified terrain-corrected gamma-0 backscatter, and a 3×3 Lee speckle filter. Acquisition availability varies; cloud cover does not block radar acquisition.

The app displays the layer name, source and requested date window with each result. The output is a processed image preview, not a live video feed. A layer may return an error or low-quality image if the required bands are unavailable for the selected acquisition window.

## Available layer catalogue

### Visual composites
- **True colour** — natural-looking red/green/blue image (B04/B03/B02).
- **False colour** — near-infrared/red/green composite (B08/B04/B03) that makes vegetation stand out.
- **SWIR composite** — SWIR2/NIR narrow/red composite (B12/B8A/B04) for broad surface and vegetation-moisture patterns.
- **Red-edge composite** — red-edge band composite (B07/B06/B05) for canopy pattern inspection.

### Crop and vegetation indices
- **NDVI, GNDVI** — broad vegetation greenness signals using red or green with NIR.
- **NDRE, NDRE-2, NDRE-3** — red-edge variants for complementary canopy/chlorophyll-sensitive signals.
- **EVI, EVI-2** — enhanced vegetation indices; EVI uses blue/red/NIR and EVI-2 uses red/NIR.
- **SAVI, OSAVI, MSAVI-2** — soil-adjusted vegetation indices, useful where soil is visible between plants.
- **RECI, CI Green, MTCI, MCARI, TCARI** — spectral chlorophyll/pigment-sensitive proxies that need crop- and stage-specific interpretation.
- **NIRv, ARVI, VARI, SIPI, DVI, RVI** — additional canopy, visible reflectance, pigment and ratio indicators.

### Moisture and water
- **NDMI** — NIR/SWIR vegetation-water-content proxy. It is not soil moisture.
- **MSI** — SWIR/NIR moisture-stress ratio; higher values can be consistent with lower canopy water content.
- **NDWI** — green/NIR water index, commonly used to highlight open water.
- **MNDWI** — green/SWIR water index, commonly used to emphasize open water.

### Surface and environmental context
- **BSI** — highlights bare-soil exposure; it does not measure soil fertility or nutrients.
- **NDBI** — built-up surface context, not a crop-health measure.
- **NBR, NBR-2** — burn/disturbance and surface-change indicators, best interpreted across dates.
- **NDSI** — snow index; included for catalogue completeness and has limited routine relevance to farms in Maharashtra.

## Sentinel-1 radar catalogue

- **VV backscatter** — co-polarized radar return shown in dB.
- **VH backscatter** — cross-polarized radar return shown in dB.
- **VV + VH composite** — RGB visualization combining VV, VH and their dB contrast.
- **VV / VH ratio** — dB difference (VV minus VH), a relative polarization-contrast feature.

Sentinel-1 uses C-band synthetic-aperture radar rather than optical reflectance. The current request uses the `sentinel-1-grd` collection, IW mode, dual VV+VH polarization (DV), high-resolution pixel spacing, orthorectification, Copernicus DEM 30 terrain correction and a 3×3 Lee speckle filter. The Process API nominal pixel spacing is 10 m for IW at HIGH resolution; displayed image dimensions do not create finer ground detail.

## Interpretation and limitations

Sentinel-2 layers are spectral indicators calculated from surface reflectance, while Sentinel-1 layers are radar-backscatter visualizations. Neither is a substitute for direct field measurements. In particular:
- Satellite indices do **not** directly measure soil N, P, K, pH, EC, salinity, organic carbon, soil moisture, fertilizer requirement, disease, or yield.
- Sentinel-1 VV/VH backscatter and their ratio do **not** directly measure soil N, P, K, pH, EC, salinity, root-zone soil moisture, fertilizer requirement, disease, or yield. Radar return also changes with surface roughness, tillage, crop structure, incidence angle, topography and acquisition geometry.
- Sentinel-1 can acquire through cloud and at night, but it does not simply see through dense vegetation. Use comparable orbit geometry for time-series comparisons and validate any moisture interpretation against SENSOTECH probes or field measurements.
- At nominal 10 m IW high-resolution spacing, a one-acre field contains only about 40 nominal 10 m ground cells in area. Boundary alignment and valid-data coverage change the usable count; the preview is resampled for display and is not a higher-resolution measurement.
- NDMI/MSI indicate vegetation/canopy moisture-related signals, not water content measured in the soil profile.
- Chlorophyll-sensitive indices (including NDRE, RECI, CI Green, MTCI, MCARI and TCARI) are proxies. They are affected by crop type, growth stage, canopy structure, soil background, atmosphere and illumination; they need local crop-specific validation before being used for recommendations.
- BSI estimates exposed/bare surface patterns and must not be reported as a soil fertility or nutrient score.
- B02/B03/B04/B08 are 10 m native bands; red-edge, narrow-NIR and SWIR bands (including B05/B06/B07/B8A/B11/B12) are 20 m native bands. A mixed-band index inherits the coarser input band's spatial detail; the image display size does not create finer ground resolution.
- Cloud, cirrus, cloud shadow, snow and invalid pixels are masked according to the Sentinel-2 Scene Classification Layer. Some haze, thin cloud, mixed pixels, topography and land-cover effects may remain.

Use satellite indicators together with SENSOTECH's calibrated physical soil-sensor readings, crop stage, field scouting and laboratory tests where needed. Do not make fertilizer, pesticide or irrigation decisions from one index alone.

## Troubleshooting

- **Setup required:** Add both CDSE variables to Render and redeploy the API.
- **Authentication failed:** Recheck the OAuth client ID and secret in Render. Recreate the OAuth client if the secret was lost.
- **No usable image:** Widen the date window (within 60 days) or choose a different period with lower cloud cover.
- **Boundary storage limit:** Simplify the polygon. Do not upload a high-resolution survey trace as thousands of vertices.
- **API unavailable:** Check the Render sensotech service health and deploy logs.

## OpenStreetMap farm location context

Satellite View includes an interactive OpenStreetMap embed for the saved farm boundary. The map is centred on the boundary's calculated centre and zoomed to include the surrounding area. It helps farmers orient themselves using roads, settlements, waterways and mapped places.

- The embed uses OpenStreetMap's official `https://www.openstreetmap.org/export/embed.html` map view. No SENSOTECH API key or extra map-library dependency is required.
- The map is a roads-and-places base map, not satellite imagery, a cadastral survey, or a verified overlay of the uploaded farm polygon. The marker identifies the approximate farm-boundary centre.
- Visible attribution links to OpenStreetMap contributors and the Open Database License (ODbL). A Report a map issue link is provided.
- Tile access is through the embedded OpenStreetMap site in the user's browser. Do not proxy tiles through the SENSOTECH API, bulk-download them, prefetch map regions, or offer offline tile downloads from the community tile servers.
- The standard OpenStreetMap tile service is best-effort and has no service-level guarantee. For high-volume or commercial production usage requiring predictable availability, choose a hosted OSM-derived tile provider with suitable commercial terms or self-host tiles.

Official references:
- Tile usage policy: https://operations.osmfoundation.org/policies/tiles/
- Copyright and ODbL attribution: https://www.openstreetmap.org/copyright
- OSM export/embed guide: https://wiki.openstreetmap.org/wiki/Export


## ISRO NRSC Bhoonidhi — NISAR L4 soil-moisture context

The satellite field-report catalogue can optionally request authenticated Bhoonidhi browse previews when the API service has both server-side credentials configured:

- Render environment variables: `BHOONIDHI_USER_ID` and `BHOONIDHI_PASSWORD`. Never put these values in source code, a browser bundle, or a chat message.
- The API dynamically discovers Bhoonidhi STAC collections and supports the NISAR L4 soil-moisture collection aliases `NISAR_SSAR_SoilMoisture` and `NISAR_SSAR-Beta_SoilMoisture` only when the provider reports them as available.
- The product is the ISRO NISAR L4 Volumetric Soil Moisture 100 m Beta v1.0.0 product. It is provisional and represents surface soil moisture derived using an active-passive approach (NISAR S-band SAR with SMAP L-band brightness-temperature input).
- The layer is supplementary environmental context. It is not root-zone moisture, an irrigation prescription, a pest indicator, or a soil NPK/pH/EC measurement.
- A JPEG browse image can be attached to the report when the provider exposes a usable preview. The current preview route does **not** download or numerically process the full GeoTIFF + Retrieval Quality Flag (RQF) pair. Do not infer numeric pixel values, percentages, or farm-specific moisture zones from the JPEG.
- Any future numeric analysis must ingest the original GeoTIFF and its matching RQF GeoTIFF together, set fill values to no-data, use RQF 0 as the primary quantitative class, treat RQF 1/2 as texture-limit constrained, RQF 3/4 as qualitative caution, and exclude RQF 5. The product documentation notes known limitations for dense vegetation, steep slopes, nearby water and recent standing water/rain.
- Always show the actual acquisition date. Do not label the processing date as the observation date.

Official Bhoonidhi portal and API documentation:
- https://bhoonidhi.nrsc.gov.in/
- https://bhoonidhi.nrsc.gov.in/bhoonidhi-api/

## Ten-day pest early-warning workflow

SENSOTECH's primary satellite/agronomy objective is early warning for crop-pest risk up to 10 days ahead. The Farm AI 10-day Pest Watch now requests a targeted, fresh satellite image time-series before combining it with the forecast and surveillance data:

- A 30-day image comparison is split into two adjacent 15-day windows: an earlier baseline and a recent window. Each uses the same five layers in both windows: Sentinel-2 true colour, NDVI, NDRE, NDMI and Sentinel-1 VH radar backscatter. The API uses best-cloud mosaicking within each time window; these are window composites, not guaranteed single-scene acquisitions.
- The baseline and recent image for each layer are returned as a side-by-side pair. Gemini vision compares the previews and can flag possible spatially coherent canopy/vegetation-structure anomalies for field scouting. Missing, cloudy or unusable layers are explicitly reported.
- Image anomalies are not pest-specific. Crop stage, drought, waterlogging, nutrient stress, weeds, harvest/tillage, cloud/shadow and radar geometry can produce similar signals. Satellite previews cannot name a pest species or prove an infestation. A close-up Camera AI image, leaf inspection or trap observation is needed to investigate a hotspot.
- A location-based weather forecast for up to 10 days, including daily temperature, rainfall, rainfall probability, humidity and wind fields when the provider returns them. A fallback provider may return fewer than 10 forecast days; the API reports the actual count.
- Recent, location/crop-filtered CROPSAP village surveillance records. These are dated village observations, not a diagnosis or prediction for the selected farm.
- The latest saved satellite report context and optional farmer-entered scouting/trap notes. Farmer-reported notes are not automatically treated as independently verified trap observations. NISAR L4 surface moisture is contextual only and cannot identify a pest or predict an outbreak by itself.

**Important model gate:** The current code intentionally does not issue a pest probability, named 10-day outbreak prediction, or outbreak date. No locally validated crop × pest × region × growth-stage model is registered in the production code, and historical research coefficients must not be copied into a commercial model without checking data rights/licensing and local validation. Until an approved model is trained/validated against suitable Maharashtra field observations and live trap/scouting evidence, the UI shows a scouting watch only and states that no pest forecast is issued.

A future model must be validated separately for each supported crop/pest/region/stage combination, compared against a holdout season/area, calibrated, and monitored for false alarms and missed outbreaks before it can issue risk levels. Weather favourability or satellite anomalies alone are not a pest forecast.


### Pest prediction model development (research-only)

Target: independently validated warnings 8–10 calendar days before a verified crop-specific pest threshold event. The weather window now requests 11 dates including today and retains tomorrow through day 10 in IST, rejecting duplicate or missing dates. This is a weather horizon, not proof of achievable forecast lead time.

- [ICAR-NRIIPM Cotton Pink Bollworm Forecasting System](https://nriipm.res.in/CPBFS/Default.aspx) and [methodology](https://nriipm.res.in/CPBFS/Method1.aspx): Maharashtra cotton candidate, provider describes 1–2 week forecasts. Requires eight inputs; daily weather data alone cannot reproduce the model. Obtain approved model access, predictor time windows, climatology, RH statistic and MAI/SMI definitions from ICAR before any automated submission. [Provider disclaimer](https://nriipm.res.in/CPBFS/Disclaimer.aspx) requires field verification.
- [Akola cotton sucking pest forewarning research (2018)](https://doi.org/10.54386/jam.v20i1.507): reports two to three weeks lead for aphids, thrips and leafhopper outcomes using historical data; reproduce study equations and evaluate on newer field observations before use.

Validation protocol: acquire time-stamped field-level positive **and negative** scouting/trap observations, sowing dates, crop stages, pest identity and a defined threshold, with archived weather forecasts as issued at each cutoff (not hindsight weather). Separate farms/seasons between training, calibration and holdout, prevent future-data leakage, compare against seasonal and persistence baselines, measure event recall at >=8 and >=10 days, false alerts per field-week and precision; report missing observations and lead-time distribution. No deployment until an agronomist reviews the input contract and prospective local holdout performance. The CROPSAP advisory register alone is not a complete incidence dataset; no advisory must never be treated as no pest.


#### ICAR-CICR experimental pink bollworm thermal model

Source: [Field phenology study, Scientific Reports 2021](https://doi.org/10.1038/s41598-020-80184-6). The study calibrated 13/34 °C cutoffs and used a single-sine horizontal upper cutoff to accumulate approximately 500 ± 10 Celsius-degree-days between consecutive male-moth catch peaks. The offline `pink-bollworm-phenology.ts` calculation uses these research parameters and requires a documented, previously verified peak, a confirmation date not after the last complete observed day, and contiguous observed and ten future temperature dates without duplicates. It excludes the peak day explicitly; compare this convention with the source implementation. It returns only potential thermal milestones after the cutoff, not an outbreak, probability, ETL or advice. The model is not invoked by a production API; synthetic tests are mathematical checks, not accuracy evidence. A field peak is not equivalent to initial infestation. Real-world issue timestamps, location, variety, crop-stage and intervention data need to be retained for independent lead-time and false-alarm validation before activation.

Data access: seek ICAR-CICR Nagpur support (official contact: https://aiccip.cicr.org.in/contact-us/) for anonymized daily/weekly paired trap, phenology and weather records, sampling intervals, model validation data and the original degree-day convention. Seek ICAR-NRIIPM CPBFS authorised programmatic model access and predictor definitions (https://nriipm.res.in/CPBFS/disclaimer.aspx). Seek PDKV Akola surveillance and field-season ground truth (https://www.pdkv.ac.in/?page_id=3238). No access or data-sharing agreement is assumed.


#### Soybean, pigeonpea and chickpea research candidates

The research catalogue matches exact Marathi/Hindi/English crop aliases for these additional crops. Source geography and outcome are preserved; these are not production risk models. The soybean range comparison functions (girdle beetle weekly peak-weather profile and rust hourly canopy wetness conditions) are offline only. They require explicit source-compatible observations; no matches or missing inputs can certify safety. The former uses published peak SMW 34–37 ranges and two lag weeks; the latter checks three or more consecutive documented wet hours within the bulletin's descriptive temperature/RH ranges. These are conservative comparison conventions, not validated predictive thresholds. An independently verified leaf-wetness model or field measurements are required; routine weather forecast humidity is insufficient. Neither comparison returns a probability, incidence estimate, pest diagnosis or treatment. No 8–10 day local validation exists.

Sources and limitations: [soybean girdle beetle](https://doi.org/10.54386/jam.v23i2.65), [soybean pod borer](https://doi.org/10.54386/jam.v21i4.286), [ICAR-CRIDA semilooper](https://www.icar-crida.res.in/assets_c/img/Annualreports/AR21.pdf#page=46) (one-week potential), [soybean rust extension bulletin](https://icar-nsri.res.in/pdfdoc/ExtensionBulletin2021E.pdf#page=37), [PDKV Akola pulses study](https://www.pdkv.ac.in/pkv_journal/PKVResJ-Vol.34%28II%29-2010.pdf#page=108), [pigeonpea sterility mosaic](https://doi.org/10.56093/ijas.v90i10.107971) (viral/mite-vectored), [ICRISAT Phytophthora research](https://oar.icrisat.org/11479/1/Sharma%20et%20al%2C%202019%20_Bali%20_Digitally%20enabled%20climate.pdf#page=1) (oomycete, not true fungus), [Rahuri chickpea pod borer](https://doi.org/10.5958/0974-8172.2020.00053.X), [chickpea dry root rot](https://doi.org/10.1038/s41598-021-85928-6) (seasonal ANN, not daily forecast). Require source weights, aggregation, outcomes and contemporary independent Vidarbha holdouts before registration.
