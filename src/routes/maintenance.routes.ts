import { Router } from "express";
import reservations from "../controllers/reservations.controller.js";

const router = Router();

router.post("/v1/maintenance/expire-reservations", reservations.expire);

export default router;
