# Pairing a SENSOTECH sensor

Deploy the API and dashboard together. Configure DATABASE_URL on the API and use the same PostgreSQL database for provisioning. The original admin Mauli Firebase feed stays independent.

1. In a private terminal with DATABASE_URL configured, run `node lib/db/provision-sensor.mjs 001` from the repo root. This creates the table if needed and registers one new ID. Use a distinct 3–12 digit string for each unit. A duplicate fails without replacing credentials.
2. Encode only the printed private QR payload as a QR using an offline QR printer. Put it inside the box and print the human-readable number separately. The first signed-in scanner claims the unit for that account and farm. Keep the device key off the label.
3. Configure the uploader to POST fresh samples over HTTPS to `/api/sensors/001/readings` with the device's `X-Sensor-Key` header and `Content-Type: application/json`. Example body:

```json
{"moisture":42,"temperature":27,"ph":6.9,"ec":620,"salinity":310,"nitrogen":115,"phosphorus":35,"potassium":190}
```

Send numeric values in the dashboard units. Omit missing values. Each successful POST returns 204 and replaces the last sample. The timestamp is server receipt time. Do not replay buffered data as fresh. The existing single-path Firebase uploader needs this new POST for numbered sensors.

4. Sign in, select the farm and scan from the camera or gallery. The active number is remembered per account and farm on this browser. Rescan on another browser or to switch units. Only the original account and farm can reuse a claimed QR. Scanning another unit does not transfer ownership of the previous one.
5. Check the number and a known reading. The dashboard polls every 30 seconds. After 15 minutes without an upload, the sample is marked stale. A paired feed never falls back to demo readings.
