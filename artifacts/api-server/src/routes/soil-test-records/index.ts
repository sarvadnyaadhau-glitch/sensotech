
import { Router, type Request, type Response } from "express";
import { getAuth } from "@clerk/express";
import { db, soilTestRecords } from "@workspace/db";
import { and, desc, eq } from "drizzle-orm";

const router = Router();

const parameters = [
  "nitrogen",
  "phosphorus",
  "potassium",
  "moisture",
  "temperature",
  "ph",
  "ec",
] as const;

function validateRecord(body: any) {
  if (!body || typeof body.farmName !== "string" || !body.farmName.trim()) {
    return false;
  }

  if (!body.measuredAt || Number.isNaN(Date.parse(body.measuredAt))) {
    return false;
  }

  return parameters.every((key) => {
    const value = Number(body[key]);

    return (
      body[key] !== undefined &&
      body[key] !== null &&
      String(body[key]).trim() !== "" &&
      Number.isFinite(value)
    );
  });
}

function getValues(body: any): {
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  moisture: string;
  temperature: string;
  ph: string;
  ec: string;
} {
  return {
    nitrogen: String(body.nitrogen),
    phosphorus: String(body.phosphorus),
    potassium: String(body.potassium),
    moisture: String(body.moisture),
    temperature: String(body.temperature),
    ph: String(body.ph),
    ec: String(body.ec),
  };
}

// GET: Fetch logged-in user's records
router.get("/", async (req: Request, res: Response) => {
  try {
    const { userId } = getAuth(req);

    if (!userId) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    const records = await db
      .select()
      .from(soilTestRecords)
      .where(eq(soilTestRecords.userId, userId))
      .orderBy(desc(soilTestRecords.createdAt));

    res.json({ records });
  } catch {
    res.status(500).json({ error: "Failed to fetch soil test records" });
  }
});

// POST: Create soil test record
router.post("/", async (req: Request, res: Response) => {
  try {
    const { userId } = getAuth(req);

    if (!userId) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (!validateRecord(req.body)) {
      res.status(400).json({ error: "Invalid soil test data" });
      return;
    }

    const [record] = await db
      .insert(soilTestRecords)
      .values({
        userId,
        farmName: req.body.farmName.trim(),
        ...getValues(req.body),
        measuredAt: new Date(req.body.measuredAt),
      })
      .returning();

    res.status(201).json({ record });
  } catch {
    res.status(500).json({ error: "Failed to create soil test record" });
  }
});

// PUT: Update own record
router.put("/:id", async (req: Request, res: Response) => {
  try {
    const { userId } = getAuth(req);
    const id = Number(req.params.id);

    if (!userId) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (!Number.isSafeInteger(id) || id <= 0 || !validateRecord(req.body)) {
      res.status(400).json({ error: "Invalid soil test data" });
      return;
    }

    const [record] = await db
      .update(soilTestRecords)
      .set({
        farmName: req.body.farmName.trim(),
        ...getValues(req.body),
        measuredAt: new Date(req.body.measuredAt),
      })
      .where(
        and(
          eq(soilTestRecords.id, id),
          eq(soilTestRecords.userId, userId)
        )
      )
      .returning();

    if (!record) {
      res.status(404).json({ error: "Record not found" });
      return;
    }

    res.json({ record });
  } catch {
    res.status(500).json({ error: "Failed to update soil test record" });
  }
});

// DELETE: Delete own record
router.delete("/:id", async (req: Request, res: Response) => {
  try {
    const { userId } = getAuth(req);
    const id = Number(req.params.id);

    if (!userId) {
      res.status(401).json({ error: "Authentication required" });
      return;
    }

    if (!Number.isSafeInteger(id) || id <= 0) {
      res.status(400).json({ error: "Invalid record ID" });
      return;
    }

    const [record] = await db
      .delete(soilTestRecords)
      .where(
        and(
          eq(soilTestRecords.id, id),
          eq(soilTestRecords.userId, userId)
        )
      )
      .returning();

    if (!record) {
      res.status(404).json({ error: "Record not found" });
      return;
    }

    res.json({ success: true });
  } catch {
    res.status(500).json({ error: "Failed to delete soil test record" });
  }
});

export default router;
