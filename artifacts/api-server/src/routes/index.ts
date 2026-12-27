import { Router, type IRouter } from "express";
import sensors from "./sensors";
import healthRouter from "./health";
import newsRouter from "./news";
import farmAIRouter from "./farm-ai";
import cropPlanRouter from "./crop-plan";
import adminRouter from "./admin";
import satelliteRouter from "./satellite";
import weatherRouter from "./weather";
import cameraAIRouter from "./camera-ai";
import { requireAdmin } from "../lib/admin";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/sensors", sensors);
router.use("/news", requireAuth, newsRouter);
router.use("/farm-ai", requireAuth, farmAIRouter);
router.use("/camera-ai", requireAuth, cameraAIRouter);
router.use("/crop-plan", requireAuth, cropPlanRouter);
router.use("/satellite", requireAuth, satelliteRouter);
router.use("/weather", requireAuth, weatherRouter);
router.use("/admin", requireAdmin, adminRouter);

export default router;
