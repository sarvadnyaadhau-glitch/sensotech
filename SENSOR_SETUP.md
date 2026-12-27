# Sensor 001 pilot

Deploy the API and frontend together. The existing APK continues writing to Firebase RTDB /sensorData. Only 001 maps to this physical Mauli feed. Never route a second unit here.

The original verified owners retain their Mauli view. Scanning the private label grants the selected account and farm dashboard access to the physical sensor. A training dashboard that scans the label will display actual Mauli readings. Treat the QR like a key. Do not share it publicly.

The API checks the printed code against a digest. The first claim stores the account and selected farm in the verified administrator's private Clerk metadata field sensotech001. Reopening the dashboard checks this field. Clerk must have a verified ADMIN_EMAIL account and working backend credentials. No new database or APK changes are required.

Use one API instance for this pilot. Concurrent claims are serialized only in-process. Before scaling, switch to atomic server-side claims and per-unit Firebase authorization. The QR check gates the app UI and does not change Firebase rules. Verify RTDB permissions separately before distributing hardware. To transfer the device, revoke the previous binding, rotate the private label and invalidate existing access first.
