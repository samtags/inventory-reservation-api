import { Router } from "express";
import validateRequest from "../middlewares/validateRequest.js";
import reservations from "../controllers/reservations.controller.js";
import {
  createReservationSchema,
  confirmReservationParamsSchema,
} from "../validations/repository.schema.js";
import validateRequestParams from "../middlewares/validateRequestParams.js";

const router = Router();

router.post(
  "/v1/reservations",
  validateRequest(createReservationSchema),
  reservations.create,
);

router.post(
  "/v1/reservations/:id/confirm",
  validateRequestParams(confirmReservationParamsSchema),
  reservations.confirm,
);

router.post("/v1/reservations/:id/cancel", () => {});

router.post("/v1/maintenance/expire-reservations", () => {});

export default router;
