import { Router, type IRouter } from "express";
import { clerkClient, getAuth } from "@clerk/express";
import { createHash } from "node:crypto";
import { ADMIN_EMAIL } from "../lib/admin";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();
const labelDigest =
  "da6f145dee211da5a28a4206162c1954eb908a71faed65679d2fbd27615a0306";
const validFarm = (value: unknown) =>
  typeof value === "string" &&
  ["mauli", "mauli-training", "kranti", "sarvadnya"].includes(value);

// The single-unit pilot keeps one binding in the existing administrator's
// private Clerk metadata. No database credentials or QR secret in the app.
async function registry() {
  const { data } = await clerkClient.users.getUserList({
    emailAddress: [ADMIN_EMAIL],
  });
  const admin = data.find((u) =>
    u.emailAddresses.some(
      (a) =>
        a.emailAddress.toLowerCase() === ADMIN_EMAIL &&
        a.verification?.status === "verified",
    ),
  );
  if (!admin) throw Error("Sensor owner unavailable");
  return admin;
}
router.use(requireAuth);
let claiming = false;
router.post("/pair", async (req, res) => {
  const { code, farmId } = req.body ?? {};
  const userId = getAuth(req).userId;
  if (
    !userId ||
    !validFarm(farmId) ||
    typeof code !== "string" ||
    createHash("sha256").update(code).digest("hex") !== labelDigest
  )
    return res.sendStatus(403);
  if (claiming) return res.sendStatus(409);
  claiming = true;
  try {
    const admin = await registry();
    const binding = JSON.stringify([userId, farmId]);
    const current = admin.privateMetadata.sensotech001;
    if (current != null && current !== binding) return res.sendStatus(403);
    if (current == null) {
      await clerkClient.users.updateUserMetadata(admin.id, {
        privateMetadata: { sensotech001: binding },
      });
    }
    return res.json({ id: "001" });
  } catch {
    return res.sendStatus(503);
  } finally {
    claiming = false;
  }
});
router.get("/current", async (req, res) => {
  const { farmId } = req.query;
  if (!validFarm(farmId)) return res.sendStatus(400);
  try {
    const admin = await registry();
    const matches =
      admin.privateMetadata.sensotech001 ===
      JSON.stringify([getAuth(req).userId, farmId]);
    return res.json({ id: matches ? "001" : null });
  } catch {
    return res.sendStatus(503);
  }
});
export default router;
