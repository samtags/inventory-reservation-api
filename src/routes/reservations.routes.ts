import { Router } from "express";
import validateRequest from "../middlewares/validateRequest.js";
import reservations from "../controllers/reservations.controller.js";
import { createReservationSchema } from "../validations/repository.schema.js";

const router = Router();

router.post(
  "/v1/reservations",
  validateRequest(createReservationSchema),
  reservations.create,
);

router.post("/v1/reservations/:id/confirm", () => {});

router.post("/v1/reservations/:id/cancel", () => {});

router.post("/v1/maintenance/expire-reservations", () => {});

export default router;
