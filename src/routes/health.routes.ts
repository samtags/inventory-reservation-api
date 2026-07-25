import { Router } from "express";
import health from "../controllers/health.controller.js";

const router = Router();

router.get("/health", health.check);
router.get("/health/db", health.db);

export default router;
