/**
 * SENSOTECH Phase 2.3 — Firebase Realtime Database -> PostgreSQL sensor ingestion worker.
 *
 * Standalone worker (not an HTTP route). It listens to Firebase Realtime Database
 * (`/sensorData`), validates the seven required metrics, and persists genuine
 * readings into the existing `sensor_readings` table.
 *
 * All three farms (mauli, sarvadnya, kranti) share the same physical sensor, so a
 * single physical reading is persisted per sensor snapshot.
 */
import { applicationDefault, deleteApp, getApp, getApps, initializeApp } from "firebase-admin/app";
import { getDatabase, type DataSnapshot, type Reference } from "firebase-admin/database";
import { desc, eq } from "drizzle-orm";
import { db, pool, sensorReadings, type SensorReading } from "@workspace/db";
import { logger } from "../lib/logger";

/** Exact Firebase Realtime Database path that carries the shared physical sensor payload. */
const SENSOR_PATH = "/sensorData";

/** Existing Firebase project database (public endpoint, not a credential). */
const DATABASE_URL =
  process.env.FIREBASE_DATABASE_URL ?? "https://sensotech-939b4-default-rtdb.firebaseio.com";

/** The seven metrics the database schema requires to be NOT NULL. */
const METRIC_KEYS = [
  "nitrogen",
  "phosphorus",
  "potassium",
  "moisture",
  "ph",
  "temperature",
  "ec",
] as const;

type MetricKey = (typeof METRIC_KEYS)[number];
type NormalizedMetrics = Record<MetricKey, string>;

/** Bounded retries for transient database failures. */
const MAX_DB_ATTEMPTS = 3;
const RETRY_BASE_DELAY_MS = 500;

/** Firebase Admin app owned by this process (initialized once, reused if present). */
const firebaseApp =
  getApps().length > 0
    ? getApp()
    : initializeApp({
        // Application Default Credentials: honors GOOGLE_APPLICATION_CREDENTIALS,
        // the gcloud / Cloud Run workload identity mechanism, and the metadata server.
        credential: applicationDefault(),
        databaseURL: DATABASE_URL,
      });

let sensorRef: Reference | null = null;
let shuttingDown = false;
let shutdownStarted = false;

/** Serializes listener event processing so snapshots are handled one at a time. */
let processingQueue: Promise<void> = Promise.resolve();

function enqueue(task: () => Promise<void>): Promise<void> {
  processingQueue = processingQueue.then(task).catch((error: unknown) => {
    logger.error({ err: error }, "Unhandled error while processing sensor snapshot");
  });
  return processingQueue;
}

function delay(ms: number): Promise<void> {
  return new Promise<void>((resolve) => {
    setTimeout(resolve, ms);
  });
}

/**
 * Accepts a finite numeric value or a string that parses to a finite number.
 * Returns the normalized numeric string, or null when the value is not a genuine metric.
 */
function normalizeNumeric(value: unknown): string | null {
  if (typeof value === "number") {
    return Number.isFinite(value) ? String(value) : null;
  }

  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? String(parsed) : null;
  }

  return null;
}

/**
 * Validates the payload and extracts all seven metrics.
 * Returns null when any metric is missing, non-numeric, or not finite.
 */
function extractMetrics(payload: Record<string, unknown>): NormalizedMetrics | null {
  const metrics = {} as NormalizedMetrics;

  for (const key of METRIC_KEYS) {
    const normalized = normalizeNumeric(payload[key]);
    if (normalized === null) {
      return null;
    }
    metrics[key] = normalized;
  }

  return metrics;
}

function rowToMetrics(row: SensorReading): NormalizedMetrics {
  const metrics = {} as NormalizedMetrics;

  for (const key of METRIC_KEYS) {
    metrics[key] = String(row[key]);
  }

  return metrics;
}

function metricsEqual(a: NormalizedMetrics, b: NormalizedMetrics): boolean {
  return METRIC_KEYS.every((key) => Number(a[key]) === Number(b[key]));
}

function errorCode(error: unknown): string | null {
  if (typeof error === "object" && error !== null && "code" in error) {
    const code = (error as { code?: unknown }).code;
    if (typeof code === "string") {
      return code;
    }
  }
  return null;
}

function isUniqueViolation(error: unknown): boolean {
  return errorCode(error) === "23505";
}

/** Transient/connection-level PostgreSQL failures worth a bounded retry. */
function isTransientDbError(error: unknown): boolean {
  const code = errorCode(error);
  if (code !== null) {
    if (
      code === "ECONNRESET" ||
      code === "ECONNREFUSED" ||
      code === "ETIMEDOUT" ||
      code === "EPIPE" ||
      code === "57P01" ||
      code === "57P02" ||
      code === "57P03" ||
      code === "53300"
    ) {
      return true;
    }
    // Class 08 (connection exception), 40 (transaction rollback), 53 (insufficient resources).
    return code.startsWith("08") || code.startsWith("40") || code.startsWith("53");
  }

  if (typeof error === "object" && error !== null && "message" in error) {
    const message = (error as { message?: unknown }).message;
    if (typeof message === "string") {
      return /connection terminated|timeout|terminating connection|connection reset/i.test(message);
    }
  }

  return false;
}

async function fetchLatestReading(): Promise<SensorReading | null> {
  const rows = await db
    .select()
    .from(sensorReadings)
    .where(eq(sensorReadings.sensorPath, SENSOR_PATH))
    .orderBy(desc(sensorReadings.receivedAt), desc(sensorReadings.id))
    .limit(1);

  return rows[0] ?? null;
}

/** Best-effort read used while recovering from ambiguous write outcomes. */
async function fetchLatestReadingSafely(): Promise<SensorReading | null> {
  try {
    return await fetchLatestReading();
  } catch (error: unknown) {
    logger.warn({ err: error }, "Unable to read the latest stored reading");
    return null;
  }
}

/**
 * Inserts a validated reading with bounded retries for transient database failures.
 * After an ambiguous failure the latest stored reading is re-checked so the same
 * physical snapshot is not inserted twice.
 */
async function persistReading(
  metrics: NormalizedMetrics,
  rawPayload: Record<string, unknown>,
): Promise<void> {
  for (let attempt = 1; attempt <= MAX_DB_ATTEMPTS; attempt += 1) {
    try {
      await db.insert(sensorReadings).values({
        sensorPath: SENSOR_PATH,
        nitrogen: metrics.nitrogen,
        phosphorus: metrics.phosphorus,
        potassium: metrics.potassium,
        moisture: metrics.moisture,
        ph: metrics.ph,
        temperature: metrics.temperature,
        ec: metrics.ec,
        // No verified hardware measurement timestamp is available from the device payload;
        // `updatedAt` / `timestamp` are not confirmed hardware measurement times.
        measuredAt: null,
        hardwareTimestamp: false,
        // Preserve the original Firebase payload verbatim.
        rawPayload,
      });

      logger.info({ sensorPath: SENSOR_PATH, attempt }, "Stored sensor reading");
      return;
    } catch (error: unknown) {
      if (isUniqueViolation(error)) {
        logger.info(
          { sensorPath: SENSOR_PATH },
          "Skipping reading that conflicts with the existing unique constraint",
        );
        return;
      }

      if (!isTransientDbError(error) || attempt === MAX_DB_ATTEMPTS) {
        logger.error(
          { err: error, sensorPath: SENSOR_PATH, attempt },
          "Failed to store sensor reading",
        );
        return;
      }

      logger.warn(
        { err: error, sensorPath: SENSOR_PATH, attempt },
        "Transient database error while storing reading; verifying stored state before retry",
      );

      const latest = await fetchLatestReadingSafely();
      if (latest !== null && metricsEqual(rowToMetrics(latest), metrics)) {
        logger.info(
          { sensorPath: SENSOR_PATH },
          "Ambiguous write outcome resolved: reading is already stored",
        );
        return;
      }

      await delay(RETRY_BASE_DELAY_MS * attempt);
    }
  }
}
/** Validates and persists one Firebase snapshot. Identical consecutive snapshots are skipped. */
async function processSnapshot(value: unknown): Promise<void> {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    logger.warn({ sensorPath: SENSOR_PATH }, "Ignoring empty or invalid sensor payload");
    return;
  }

  const rawPayload = value as Record<string, unknown>;
  const metrics = extractMetrics(rawPayload);

  if (metrics === null) {
    logger.warn(
      { sensorPath: SENSOR_PATH, keys: Object.keys(rawPayload) },
      "Skipping incomplete or invalid sensor payload",
    );
    return;
  }

  const latest = await fetchLatestReading();

  // Skip an identical consecutive snapshot; A -> B -> A transitions are still inserted.
  if (latest !== null && metricsEqual(rowToMetrics(latest), metrics)) {
    logger.debug({ sensorPath: SENSOR_PATH }, "Skipping identical consecutive sensor snapshot");
    return;
  }

  await persistReading(metrics, rawPayload);
}

function onValue(snapshot: DataSnapshot): void {
  if (shuttingDown) {
    return;
  }

  const value = snapshot.val() as unknown;
  void enqueue(() => processSnapshot(value));
}

function onListenerError(error: Error): void {
  logger.error({ err: error }, "Firebase listener error");
}

async function shutdown(signal: string): Promise<void> {
  if (shutdownStarted) {
    return;
  }
  shutdownStarted = true;
  shuttingDown = true;

  logger.info({ signal }, "Shutting down sensor ingest worker");

  // 1. Stop receiving new events and detach the Firebase listener.
  if (sensorRef !== null) {
    try {
      sensorRef.off("value", onValue);
    } catch (error: unknown) {
      logger.warn({ err: error }, "Failed to detach the Firebase listener");
    }
  }

  // 2. Drain pending writes.
  try {
    await processingQueue;
  } catch (error: unknown) {
    logger.warn({ err: error }, "Pending sensor writes did not finish cleanly");
  }

  // 3. Close Firebase resources owned by this process.
  try {
    await deleteApp(firebaseApp);
  } catch (error: unknown) {
    logger.warn({ err: error }, "Failed to release Firebase resources");
  }

  // 4. Close the database pool owned by this worker.
  try {
    await pool.end();
  } catch (error: unknown) {
    logger.warn({ err: error }, "Failed to close the database pool");
  }

  logger.info("Sensor ingest worker stopped");
}

function start(): void {
  logger.info(
    { sensorPath: SENSOR_PATH, databaseURL: DATABASE_URL },
    "Starting sensor ingest worker",
  );

  sensorRef = getDatabase(firebaseApp).ref(SENSOR_PATH);
  sensorRef.on("value", onValue, onListenerError);

  // Registered once; `process.once` plus the shutdown guard prevents duplicate handlers.
  process.once("SIGINT", () => {
    void shutdown("SIGINT").then(() => {
      process.exit(0);
    });
  });
  process.once("SIGTERM", () => {
    void shutdown("SIGTERM").then(() => {
      process.exit(0);
    });
  });
}

start();


