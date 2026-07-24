import { Router } from "express";
import health from "../controllers/health.controller.js";

const router = Router();

router
  .route("/health") //
  .get(health.check);

export default router;
