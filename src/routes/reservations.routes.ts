import { Router } from "express";
import validateRequest from "../middlewares/validateRequest.js";
import reservations from "../controllers/reservations.controller.js";
import validateRequestParams from "../middlewares/validateRequestParams.js";
import {
  createReservationSchema,
  confirmReservationParamsSchema,
  cancelReservationParamsSchema,
} from "../validations/repository.schema.js";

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

router.post(
  "/v1/reservations/:id/cancel",
  validateRequestParams(cancelReservationParamsSchema),
  reservations.cancel,
);

router.post("/v1/maintenance/expire-reservations", () => {});

export default router;
