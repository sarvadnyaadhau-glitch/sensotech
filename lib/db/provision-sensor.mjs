// Run privately once per unit. Never commit or log the printed credentials.
import pg from "pg";
import { randomBytes, createHash } from "node:crypto";
const id = process.argv[2];
if (!/^\d{3,12}$/.test(id ?? "") || !process.env.DATABASE_URL)
  throw Error("Set DATABASE_URL and pass a sensor number, e.g. 001");
const secret = () => randomBytes(24).toString("base64url");
const hash = (value) => createHash("sha256").update(value).digest("hex");
const pairing = secret(),
  device = secret();
const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
try {
  await client.query(`CREATE TABLE IF NOT EXISTS paired_sensors (
    id text PRIMARY KEY, pairing_hash text NOT NULL, device_hash text NOT NULL,
    owner_id text, farm_id text, reading jsonb, received_at timestamptz
  )`);
  await client.query(
    "INSERT INTO paired_sensors(id,pairing_hash,device_hash) VALUES ($1,$2,$3)",
    [id, hash(pairing), hash(device)],
  );
  console.log("Private QR payload:", "SENSOTECH:1:" + id + ":" + pairing);
  console.log("Device X-Sensor-Key:", device);
} finally {
  await client.end();
}
