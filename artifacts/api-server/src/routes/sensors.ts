import { Router, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { createHash } from "node:crypto";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();
const hash = (value: string) =>
  createHash("sha256").update(value).digest("hex");
const validId = (id: string) => /^\d{3,12}$/.test(id);
const validFarm = (farm: unknown) =>
  typeof farm === "string" && /^[\w-]{1,80}$/.test(farm);
const fields = [
  "nitrogen",
  "phosphorus",
  "potassium",
  "moisture",
  "ph",
  "temperature",
  "ec",
  "salinity",
];

// Device credentials are independent of the QR label and the farmer's Clerk session.
router.post("/:id/readings", async (req, res) => {
  const key = /^([\w-]{32})$/.exec(req.get("x-sensor-key") ?? "")?.[1];
  const { id } = req.params;
  if (!key || !validId(id)) return res.sendStatus(401);
  const values = Object.fromEntries(
    fields
      .filter((k) => Number.isFinite(req.body?.[k]))
      .map((k) => [k, req.body[k]]),
  );
  if (!Object.keys(values).length) return res.sendStatus(400);
  try {
    const { pool } = await import("@workspace/db");
    const result = await pool.query(
      "UPDATE paired_sensors SET reading=$1, received_at=now() WHERE id=$2 AND device_hash=$3",
      [values, id, hash(key)],
    );
    return res.sendStatus(result.rowCount ? 204 : 401);
  } catch {
    return res.sendStatus(503);
  }
});

router.use(requireAuth);
router.post("/pair", async (req, res) => {
  const { code, farmId } = req.body ?? {};
  const match =
    typeof code === "string" &&
    /^SENSOTECH:1:(\d{3,12}):([\w-]{32})$/.exec(code);
  if (!match || !validFarm(farmId)) return res.sendStatus(400);
  try {
    const { pool } = await import("@workspace/db");
    // Atomic first claim. Only the same owner and farm can repeat it.
    const result = await pool.query(
      `UPDATE paired_sensors SET owner_id=$1, farm_id=$2
       WHERE id=$3 AND pairing_hash=$4 AND
       (owner_id IS NULL OR (owner_id=$1 AND farm_id=$2)) RETURNING id`,
      [getAuth(req).userId, farmId, match[1], hash(match[2])],
    );
    if (!result.rowCount) return res.sendStatus(403);
    return res.json({ id: match[1] });
  } catch {
    return res.sendStatus(503);
  }
});

router.get("/:id", async (req, res) => {
  const { id } = req.params;
  if (!validId(id) || !validFarm(req.query.farmId)) return res.sendStatus(400);
  try {
    const { pool } = await import("@workspace/db");
    const result = await pool.query(
      `SELECT id, reading, received_at AS "receivedAt" FROM paired_sensors
       WHERE id=$1 AND owner_id=$2 AND farm_id=$3`,
      [id, getAuth(req).userId, req.query.farmId],
    );
    if (!result.rowCount) return res.sendStatus(403);
    return res.json(result.rows[0]);
  } catch {
    return res.sendStatus(503);
  }
});
export default router;
