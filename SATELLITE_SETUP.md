# SENSOTECH Phase 3 — Satellite Intelligence Setup

This guide covers the first production integration for farm satellite imagery.

## What is included

- Farm boundary upload from KML or GeoJSON (Polygon, MultiPolygon, and GeoJSON FeatureCollection).
- Manual GPS boundary entry using one latitude, longitude pair per line.
- Boundary validation, preview, and account-level persistence.
- 34 Sentinel-2 Level-2A optical layers through the Copernicus Data Space Ecosystem (CDSE) Sentinel Hub Process API: four visual composites and 30 spectral indices.
- Four Sentinel-1 GRD SAR views (VV, VH, dual-polarization composite and VV/VH ratio) through the existing Copernicus Sentinel Hub Process API pipeline.
- An optional Microsoft FarmVibes.AI SpaceEye workflow bridge that submits cloud-removal jobs using Sentinel-1 SAR + Sentinel-2 optical inputs and lets the signed-in farm owner check run status.
- A least-cloud-cover mosaicking preference over a selected date window of up to 60 days.
- Public NASA GIBS browse imagery for MODIS Terra, MODIS Aqua and VIIRS SNPP, plus MODIS daytime land-surface temperature. This source does not require API credentials.

## NASA GIBS public imagery (no API key)

The Satellite View also offers a separate **NASA · MODIS / VIIRS** mode. It requests date-specific browse imagery from NASA's public GIBS WMS endpoint and passes the returned image into the same SENSOTECH Satellite AI flow.

Available layers:
- Landsat 8/9 HLS L30 surface-reflectance browse layer — 30 m.
- MODIS Terra true colour — 250 m regional optical context.
- MODIS Aqua true colour — 250 m regional optical context.
- VIIRS SNPP true colour — coarse daily regional optical context.
- MODIS Terra NDVI (8-day) — 250 m regional vegetation trend.
- MODIS Terra daytime land-surface temperature — 1 km regional heat context.

This provider requires no API key or Render secret. The selected date is sent to NASA GIBS; some layers may snap to the nearest available acquisition date. The rendered image is a rectangular region around the saved farm boundary, not a farm-polygon clip, and the boundary is not drawn on the image.

**Critical resolution limitation:** NASA GIBS returns browse visualizations, not raw calibrated bands for SENSOTECH to calculate its own indices. The Landsat 8/9 HLS L30 layer has 30 m source resolution (a one-acre farm contains only about 4–5 nominal pixels). MODIS/VIIRS layers are coarser: a 250 m pixel covers about 6.25 hectares and a 1 km pixel about 100 hectares. SENSOTECH Satellite AI must distinguish the 30 m HLS layer from regional MODIS/VIIRS context and must not diagnose individual plants, nutrients, disease, or irrigation need from browse images. Use Sentinel-2 indices and ground sensor measurements for field-scale checks.

NASA GIBS documentation: https://nasa-gibs.github.io/gibs-api-docs/access-basics/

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

## Microsoft SpaceEye cloud removal (FarmVibes.AI)

SENSOTECH now includes a backend bridge to the Microsoft FarmVibes.AI workflow `data_ingestion/spaceeye/spaceeye`. This is not a public Microsoft imagery API or a simple tile layer. FarmVibes.AI runs a geospatial workflow that fetches Sentinel-1 and Sentinel-2 inputs, preprocesses them, computes cloud/shadow masks, and runs SpaceEye inference to produce AI-reconstructed cloud-free optical rasters for the region and time range.

### What is connected in SENSOTECH

- **Sentinel-1 SAR** remains available as its own radar preview (VV, VH, VV/VH composite and ratio) through the existing Copernicus Process API connection.
- **SpaceEye job submission** uses the saved farm boundary from the authenticated user's Clerk private metadata. The browser cannot submit an arbitrary farm geometry to this workflow.
- **Run tracking** reads the FarmVibes workflow status and output sink names.
- Requests are limited to a maximum 30-day window to reduce memory and compute pressure.
- The current bridge does not yet stream FarmVibes TIFF assets into the SENSOTECH image viewer. FarmVibes.AI stores generated assets in its own cluster storage, so an authenticated shared/object-storage delivery path is required before a raster can be previewed in SENSOTECH.

### 1. Prepare a FarmVibes.AI host

FarmVibes.AI's documented local-cluster requirements are a Linux machine (Ubuntu 20.04 is recommended), at least 16 GB RAM (32 GB recommended), 4 CPU cores and 512 GB storage (2 TB recommended), plus Docker, Git, Git LFS, curl and Python 3.8+. SpaceEye processing can consume substantial memory; large regions and long date windows can fail due to abnormal process termination.

Official quickstart: https://microsoft.github.io/farmvibes-ai/docfiles/markdown/QUICKSTART.html

From an Ubuntu terminal:

```bash
git clone https://github.com/microsoft/farmvibes-ai.git
cd farmvibes-ai
git lfs install
git lfs pull
pip install ./src/vibe_core
farmvibes-ai local setup
farmvibes-ai local status
```

The local setup command can take a while and downloads/configures the cluster and workflow images. Do not run it on a low-storage system. Follow Microsoft's current quickstart and troubleshooting guides if the cluster does not start.

### 2. Add the required Planetary Computer secret

FarmVibes.AI documents the Planetary Computer API key as required for its Sentinel-1 preprocessing workflow and SpaceEye workflow. Register for a key at https://planetarycomputer.microsoft.com/ and add it to the FarmVibes cluster (not to the SENSOTECH browser app):

```bash
farmvibes-ai local add-secret pc-sub-key "<PLANETARY_COMPUTER_API_KEY>"
```

The secret name `pc-sub-key` is the key referenced by the documented SpaceEye preprocessing workflow. Add the secret again if the FarmVibes cluster is destroyed and recreated.

Official secret guide: https://microsoft.github.io/farmvibes-ai/docfiles/markdown/SECRETS.html

### 3. Connect the SENSOTECH API server

Set these server-side environment variables on the SENSOTECH API service:

- `FARMVIBES_AI_API_URL` — FarmVibes.AI cluster base URL, without the `/v0` suffix. The bridge calls `/v0/workflows` and `/v0/runs`.
- `FARMVIBES_AI_API_TOKEN` — optional bearer token only when an authenticated reverse proxy is placed in front of the FarmVibes API. FarmVibes.AI's documented REST API does not itself define bearer authentication.

For local development, the SENSOTECH API process must be able to reach the local FarmVibes service URL printed by `farmvibes-ai local status`. A private local-cluster IP is not reachable from the deployed Render API.

For production, run FarmVibes.AI on a dedicated reachable Linux host or AKS cluster and place the REST API behind HTTPS and an authenticated reverse proxy/private network. **Do not expose the unauthenticated FarmVibes REST API directly to the public internet.** Configure the proxy token in `FARMVIBES_AI_API_TOKEN`. Never place this token or any provider secret in a `VITE_*` frontend variable, source file, GitHub commit, or browser request.

### 4. Run SpaceEye in SENSOTECH

1. Configure and start the FarmVibes.AI cluster, add the Planetary Computer secret, and make its API reachable from the SENSOTECH API server.
2. Add `FARMVIBES_AI_API_URL` (and the optional proxy token) to the server environment, then restart/redeploy that API service.
3. Open **Satellite View** and save the selected farm's boundary.
4. Use the **Microsoft SpaceEye · Cloud-free optical reconstruction** panel and check the service connection.
5. Choose a date range of up to 30 days and submit the run. Use **Refresh status** to check whether the workflow is queued, running, done or failed.

The generated image is model-reconstructed for cloudy intervals; it is not a new optical satellite observation. Validate it against actual Sentinel-2 acquisitions and field scouting before using derived indices in agronomic recommendations.

### Output-delivery limitation

A completed FarmVibes.AI run exposes output rasters as assets in the FarmVibes cluster. The standard client documentation describes these assets as local paths (for example, `file:///data/cache/...`). The current SENSOTECH bridge intentionally returns run metadata and output sink names only; it does not expose local file paths or pretend that a browser preview is available. To display the generated TIFF, configure a supported shared volume or object-storage export and add a server-side authenticated asset proxy.

FarmVibes.AI workflow: https://microsoft.github.io/farmvibes-ai/docfiles/markdown/workflow_yaml/data_ingestion/spaceeye/spaceeye.html  
REST API: https://microsoft.github.io/farmvibes-ai/docfiles/markdown/REST_API.html  
Run output / asset model: https://microsoft.github.io/farmvibes-ai/docfiles/markdown/CLIENT.html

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
