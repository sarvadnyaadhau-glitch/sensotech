
import { Router, type IRouter } from "express";
import healthRouter from "./health";
import farmAIRouter from "./farm-ai";
import cropPlanRouter from "./crop-plan";
import adminRouter from "./admin";
import { sensorDataRouter } from "./sensor-data";
import { requireAdmin } from "../lib/admin";
import soilTestRecordsRouter from "./soil-test-records";
import { requireAuth } from "../middlewares/requireAuth";

const router: IRouter = Router();

router.use(healthRouter);
router.use("/sensor-data", requireAuth, sensorDataRouter);
router.use("/soil-test-records", requireAuth, soilTestRecordsRouter);
router.use("/farm-ai", requireAuth, farmAIRouter);
router.use("/crop-plan", requireAuth, cropPlanRouter);
router.use("/admin", requireAdmin, adminRouter);

export default router;
