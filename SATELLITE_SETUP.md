# SENSOTECH Phase 3 — Satellite Intelligence Setup

This guide covers the first production integration for farm satellite imagery.

## What is included

- Farm boundary upload from KML or GeoJSON (Polygon, MultiPolygon, and GeoJSON FeatureCollection).
- Manual GPS boundary entry using one latitude, longitude pair per line.
- Boundary validation, preview, and account-level persistence.
- Sentinel-2 Level-2A true-colour and NDVI images through the Copernicus Data Space Ecosystem (CDSE) Sentinel Hub Process API.
- A least-cloud-cover mosaicking preference over a selected date window of up to 60 days.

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

1. Select **True colour** or **NDVI**.
2. Choose a date window no longer than 60 days.
3. Select **Generate satellite view**.
4. The API requests Sentinel-2 L2A data, preferring the least-cloudy overlapping tile. Scene availability and local cloud cover vary; the date range is not a guarantee that a cloud-free capture exists.

The app displays the source and requested date window with each result. The output is a processed image preview, not a live video feed.

## Interpreting NDVI

NDVI is calculated from Sentinel-2 red (B04) and near-infrared (B08) reflectance:

    NDVI = (B08 - B04) / (B08 + B04)

The colour ramp is a vegetation-greenness visualisation. NDVI is not a direct reading of soil NPK, nutrient deficiency, plant disease, irrigation requirement, or expected yield. Cloud, shadow, water, and non-vegetated pixels are masked where the scene classification layer identifies them.

Use the satellite layer together with SENSOTECH's soil sensor readings and on-farm observations. Do not make fertilizer or pesticide decisions from NDVI alone.

## Troubleshooting

- **Setup required:** Add both CDSE variables to Render and redeploy the API.
- **Authentication failed:** Recheck the OAuth client ID and secret in Render. Recreate the OAuth client if the secret was lost.
- **No usable image:** Widen the date window (within 60 days) or choose a different period with lower cloud cover.
- **Boundary storage limit:** Simplify the polygon. Do not upload a high-resolution survey trace as thousands of vertices.
- **API unavailable:** Check the Render sensotech service health and deploy logs.
