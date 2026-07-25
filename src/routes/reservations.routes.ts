import { Router } from "express";

const router = Router();

router.post("/v1/reservations", () => {});

router.post("/v1/reservations/:id/confirm", () => {});

router.post("/v1/reservations/:id/cancel", () => {});

router.post("/v1/maintenance/expire-reservations", () => {});

export default router;
